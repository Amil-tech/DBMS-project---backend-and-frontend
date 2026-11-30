from datetime import date
from decimal import Decimal
from typing import List, Optional, Tuple

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.database import inspect_db_capabilities
from app.core.exceptions import AppError
from app.models import Payment
from app.repositories import clamp_pagination


class PaymentRepository:
    def list_payments(
        self,
        db: Session,
        contract_id: Optional[int] = None,
        client_id: Optional[int] = None,
        status: Optional[str] = None,
        method: Optional[str] = None,
        due_from: Optional[date] = None,
        due_to: Optional[date] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        page, page_size, offset = clamp_pagination(page, page_size)
        clauses = ["1=1"]
        params: dict = {"limit": page_size, "offset": offset}

        if contract_id is not None:
            clauses.append("pay.contract_id = :contract_id")
            params["contract_id"] = contract_id
        if client_id is not None:
            clauses.append("ct.client_id = :client_id")
            params["client_id"] = client_id
        if status == "PAID":
            clauses.append("pay.paid_date IS NOT NULL")
        elif status == "UNPAID":
            clauses.append("pay.paid_date IS NULL")
        elif status == "OVERDUE":
            clauses.append("pay.paid_date IS NULL AND pay.due_date < CURRENT_DATE")
        elif status == "UPCOMING":
            clauses.append("pay.paid_date IS NULL AND pay.due_date >= CURRENT_DATE")
        if method:
            clauses.append("pay.method = :method")
            params["method"] = method
        if due_from is not None:
            clauses.append("pay.due_date >= :due_from")
            params["due_from"] = due_from
        if due_to is not None:
            clauses.append("pay.due_date <= :due_to")
            params["due_to"] = due_to

        where_sql = " AND ".join(clauses)
        total = int(
            db.execute(
                text(
                    f"""
                    SELECT COUNT(*)
                    FROM realestate.payment pay
                    JOIN realestate.contract ct ON ct.contract_id = pay.contract_id
                    WHERE {where_sql};
                    """
                ),
                params,
            ).scalar_one()
        )

        sql = text(
            f"""
            SELECT pay.contract_id,
                   pay.installment_no,
                   pay.due_date,
                   pay.amount,
                   pay.paid_date,
                   pay.method,
                   CASE
                       WHEN pay.paid_date IS NOT NULL THEN 'PAID'
                       WHEN pay.due_date < CURRENT_DATE THEN 'OVERDUE'
                       ELSE 'UPCOMING'
                   END AS status,
                   CASE
                       WHEN pay.paid_date IS NULL AND pay.due_date < CURRENT_DATE
                       THEN (CURRENT_DATE - pay.due_date)
                       ELSE 0
                   END AS days_overdue,
                   ct.contract_type,
                   cl.client_id,
                   cl.first_name || ' ' || cl.last_name AS client_name,
                   cl.phone AS client_phone,
                   pr.street_address
            FROM realestate.payment pay
            JOIN realestate.contract ct ON ct.contract_id = pay.contract_id
            JOIN realestate.client cl ON cl.client_id = ct.client_id
            JOIN realestate.listing l ON l.listing_id = ct.listing_id
            JOIN realestate.property pr ON pr.property_id = l.property_id
            WHERE {where_sql}
            ORDER BY pay.due_date DESC, pay.contract_id DESC, pay.installment_no ASC
            LIMIT :limit OFFSET :offset;
            """
        )
        rows = [dict(r._mapping) for r in db.execute(sql, params).all()]
        return rows, total

    def list_overdue_payments(
        self,
        db: Session,
        client_id: Optional[int] = None,
        contract_type: Optional[str] = None,
        min_days_overdue: Optional[int] = None,
        search: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int, Decimal]:
        page, page_size, offset = clamp_pagination(page, page_size)
        caps = inspect_db_capabilities(db)

        clauses = ["1=1"]
        params: dict = {"limit": page_size, "offset": offset}
        if client_id is not None:
            clauses.append("client_id = :client_id")
            params["client_id"] = client_id
        if contract_type:
            clauses.append("contract_type = :contract_type")
            params["contract_type"] = contract_type
        if min_days_overdue is not None:
            clauses.append("days_overdue >= :min_days_overdue")
            params["min_days_overdue"] = min_days_overdue
        if search:
            clauses.append(
                "(client_name ILIKE :like OR client_phone ILIKE :like OR street_address ILIKE :like OR agent_name ILIKE :like)"
            )
            params["like"] = f"%{search.strip()}%"

        where_sql = " AND ".join(clauses)
        base_source = (
            "SELECT * FROM realestate.v_overdue_payments"
            if "v_overdue_payments" in caps.views
            else """
                SELECT p.contract_id,
                       p.installment_no,
                       p.due_date,
                       p.amount,
                       (CURRENT_DATE - p.due_date) AS days_overdue,
                       c.contract_type,
                       cl.client_id,
                       cl.first_name || ' ' || cl.last_name AS client_name,
                       cl.phone AS client_phone,
                       pr.street_address,
                       a.first_name || ' ' || a.last_name AS agent_name
                FROM realestate.payment p
                JOIN realestate.contract c   ON c.contract_id  = p.contract_id
                JOIN realestate.client cl    ON cl.client_id   = c.client_id
                JOIN realestate.listing l    ON l.listing_id   = c.listing_id
                JOIN realestate.property pr  ON pr.property_id = l.property_id
                JOIN realestate.agent a      ON a.agent_id     = l.agent_id
                WHERE p.paid_date IS NULL
                  AND p.due_date < CURRENT_DATE
            """
        )

        summary_row = db.execute(
            text(
                f"""
                WITH src AS ({base_source})
                SELECT COUNT(*) AS cnt, COALESCE(SUM(amount), 0)::NUMERIC(14,2) AS amt
                FROM src
                WHERE {where_sql};
                """
            ),
            params,
        ).first()
        total = int(summary_row.cnt)
        total_amount = Decimal(summary_row.amt)

        rows = [
            dict(r._mapping)
            for r in db.execute(
                text(
                    f"""
                    WITH src AS ({base_source})
                    SELECT *
                    FROM src
                    WHERE {where_sql}
                    ORDER BY days_overdue DESC, amount DESC, contract_id ASC, installment_no ASC
                    LIMIT :limit OFFSET :offset;
                    """
                ),
                params,
            ).all()
        ]
        return rows, total, total_amount

    def get_top_debtors(self, db: Session, limit: int = 20) -> List[dict]:
        caps = inspect_db_capabilities(db)
        safe_limit = max(1, min(100, limit))
        if "v_overdue_payments" in caps.views:
            sql = text(
                """
                SELECT client_id,
                       client_name,
                       client_phone,
                       COUNT(*) AS overdue_payments,
                       SUM(amount)::NUMERIC(14,2) AS total_overdue,
                       MAX(days_overdue) AS longest_delay_days
                FROM realestate.v_overdue_payments
                GROUP BY client_id, client_name, client_phone
                ORDER BY total_overdue DESC
                LIMIT :limit;
                """
            )
        else:
            sql = text(
                """
                SELECT cl.client_id,
                       cl.first_name || ' ' || cl.last_name AS client_name,
                       cl.phone AS client_phone,
                       COUNT(*) AS overdue_payments,
                       SUM(p.amount)::NUMERIC(14,2) AS total_overdue,
                       MAX(CURRENT_DATE - p.due_date) AS longest_delay_days
                FROM realestate.payment p
                JOIN realestate.contract c ON c.contract_id = p.contract_id
                JOIN realestate.client cl ON cl.client_id = c.client_id
                WHERE p.paid_date IS NULL
                  AND p.due_date < CURRENT_DATE
                GROUP BY cl.client_id, cl.first_name, cl.last_name, cl.phone
                ORDER BY total_overdue DESC
                LIMIT :limit;
                """
            )
        return [dict(r._mapping) for r in db.execute(sql, {"limit": safe_limit}).all()]

    def record_payment_atomic(
        self,
        db: Session,
        contract_id: int,
        installment_no: int,
        method: str,
        paid_date: Optional[date] = None,
    ) -> dict:
        eff_paid = paid_date or date.today()
        caps = inspect_db_capabilities(db)
        if "sp_record_payment" in caps.procs:
            db.execute(
                text(
                    "CALL realestate.sp_record_payment(:contract_id, :installment_no, :method, :paid_date)"
                ),
                {
                    "contract_id": contract_id,
                    "installment_no": installment_no,
                    "method": method,
                    "paid_date": eff_paid,
                },
            )
            db.flush()
        else:
            payment = db.execute(
                select(Payment)
                .where(Payment.contract_id == contract_id, Payment.installment_no == installment_no)
                .with_for_update()
            ).scalar_one_or_none()
            if not payment:
                raise AppError(
                    f"Payment {installment_no} of contract {contract_id} does not exist.",
                    status_code=404,
                    code="NOT_FOUND",
                )
            if payment.paid_date is not None:
                raise AppError(
                    f"Payment {installment_no} of contract {contract_id} was already paid on {payment.paid_date}.",
                    status_code=409,
                )
            payment.paid_date = eff_paid
            payment.method = method
            db.flush()

        row = db.execute(
            text(
                """
                SELECT pay.contract_id,
                       pay.installment_no,
                       pay.due_date,
                       pay.amount,
                       pay.paid_date,
                       pay.method,
                       'PAID' AS status,
                       0 AS days_overdue,
                       ct.contract_type,
                       cl.client_id,
                       cl.first_name || ' ' || cl.last_name AS client_name,
                       cl.phone AS client_phone,
                       pr.street_address
                FROM realestate.payment pay
                JOIN realestate.contract ct ON ct.contract_id = pay.contract_id
                JOIN realestate.client cl ON cl.client_id = ct.client_id
                JOIN realestate.listing l ON l.listing_id = ct.listing_id
                JOIN realestate.property pr ON pr.property_id = l.property_id
                WHERE pay.contract_id = :contract_id AND pay.installment_no = :installment_no;
                """
            ),
            {"contract_id": contract_id, "installment_no": installment_no},
        ).first()
        return dict(row._mapping)


payment_repo = PaymentRepository()
