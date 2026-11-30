from typing import Any, Dict, Optional

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from psycopg import errors as pg_errors
from sqlalchemy.exc import DBAPIError, IntegrityError


CONSTRAINT_MESSAGES: Dict[str, str] = {
    "uq_listing_one_open_per_property": "This property already has an open listing (ACTIVE or UNDER_OFFER).",
    "uq_offer_one_accepted_per_listing": "This listing already has an accepted offer.",
    "uq_client_fin": "A client with this FIN code already exists.",
    "uq_client_email": "A client with this email address already exists.",
    "uq_agent_email": "An agent with this email address already exists.",
    "uq_agent_license": "An agent with this license number is already registered.",
    "uq_viewing_slot": "This client already has a viewing scheduled at this exact time for this listing.",
    "uq_district_city_name": "A district with this name already exists in the selected city.",
    "uq_city_name": "A city with this name already exists.",
    "uq_office_name": "An office with this name already exists.",
    "uq_amenity_name": "An amenity with this name already exists.",
    "uq_contract_listing": "This listing already has an associated contract.",
    "uq_sale_offer": "This offer is already linked to a sale contract.",
    "money_amount_check": "Monetary amount must be greater than 0.",
    "email_address_check": "Invalid email address format.",
    "phone_number_check": "Invalid phone number format (7-19 digits, optional +, spaces, hyphens, parentheses).",
    "ck_client_fin": "FIN code must be exactly 7 uppercase alphanumeric characters.",
    "ck_agent_commission": "Commission rate must be between 0.000 (0%) and 0.100 (10%).",
    "ck_agent_not_own_mgr": "An agent cannot be assigned as their own manager.",
    "ck_property_area": "Property area must be greater than 0.",
    "ck_property_year": "Year built must be between 1850 and 2030.",
    "ck_property_type": "Property type must be APARTMENT, HOUSE, or COMMERCIAL.",
    "ck_apartment_floor_no": "Floor number must be between -2 and total floors.",
    "ck_apartment_floors": "Total floors must be at least 1.",
    "ck_apartment_rooms": "Room count must be at least 1.",
    "ck_house_land": "House land area must be greater than 0.",
    "ck_house_floors": "House floor count must be at least 1.",
    "ck_house_rooms": "House room count must be at least 1.",
    "ck_commercial_parking": "Parking spaces cannot be negative.",
    "ck_commercial_usage": "Commercial usage type must be OFFICE, RETAIL, or WAREHOUSE.",
    "ck_listing_type": "Listing type must be SALE or RENT.",
    "ck_listing_status": "Listing status must be ACTIVE, UNDER_OFFER, CLOSED, or WITHDRAWN.",
    "ck_listing_dates": "Closing date cannot be earlier than the listed date.",
    "ck_listing_closed": "Closed or withdrawn listings must have a closing date; open listings cannot.",
    "ck_price_history_change": "New asking price must differ from the previous asking price.",
    "ck_viewing_status": "Viewing status must be SCHEDULED, DONE, or CANCELLED.",
    "ck_viewing_rating": "Viewing rating must be between 1 and 5.",
    "ck_viewing_rated_when_done": "A rating can only be provided when viewing status is DONE.",
    "ck_offer_status": "Offer status must be PENDING, ACCEPTED, REJECTED, or WITHDRAWN.",
    "ck_contract_type": "Contract type must be SALE or LEASE.",
    "ck_sale_commission": "Commission amount cannot be negative.",
    "ck_lease_dates": "Lease end date must be after the start date.",
    "ck_lease_deposit": "Deposit amount cannot be negative.",
    "ck_payment_inst_no": "Installment number must be at least 1.",
    "ck_payment_method": "Payment method must be CASH, CARD, or BANK_TRANSFER.",
    "ck_payment_paid": "Paid date and payment method must either both be set or both be null.",
}


class AppError(Exception):
    """Domain/application error translated to structured JSON responses."""

    def __init__(
        self,
        message: str,
        status_code: int = 400,
        code: str = "BUSINESS_RULE_VIOLATION",
        constraint: Optional[str] = None,
        details: Any = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code
        self.constraint = constraint
        self.details = details


def _error_response(
    status_code: int,
    code: str,
    message: str,
    constraint: Optional[str] = None,
    details: Any = None,
) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={
            "error": {
                "code": code,
                "message": message,
                "constraint": constraint,
                "details": details,
            }
        },
    )


def register_exception_handlers(app: FastAPI) -> None:
    """Attach centralized exception handlers for AppError, validation, and PostgreSQL errors."""

    @app.exception_handler(AppError)
    async def app_error_handler(_: Request, exc: AppError) -> JSONResponse:
        return _error_response(
            status_code=exc.status_code,
            code=exc.code,
            message=exc.message,
            constraint=exc.constraint,
            details=exc.details,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
        first = exc.errors()[0] if exc.errors() else {}
        loc = ".".join(str(x) for x in first.get("loc", []) if x != "body")
        msg = first.get("msg", "Request validation failed.")
        readable = f"{loc}: {msg}" if loc else msg
        return _error_response(
            status_code=422,
            code="VALIDATION_ERROR",
            message=readable,
            details=jsonable_encoder(exc.errors()),
        )

    @app.exception_handler(IntegrityError)
    async def integrity_error_handler(request: Request, exc: IntegrityError) -> JSONResponse:
        orig = exc.orig
        diag = getattr(orig, "diag", None)
        constraint = getattr(diag, "constraint_name", None)
        sqlstate = getattr(orig, "sqlstate", None)

        if isinstance(orig, pg_errors.UniqueViolation) or sqlstate == "23505":
            msg = CONSTRAINT_MESSAGES.get(
                constraint or "",
                "Duplicate record violates a uniqueness constraint.",
            )
            return _error_response(409, "UNIQUE_VIOLATION", msg, constraint=constraint)

        if (
            isinstance(orig, (pg_errors.ForeignKeyViolation, pg_errors.RestrictViolation))
            or sqlstate in ("23503", "23001")
        ):
            if request.method == "DELETE":
                msg = (
                    "Cannot delete this record because it is referenced by existing business history "
                    "(properties, listings, viewings, offers, or contracts)."
                )
                return _error_response(409, "FOREIGN_KEY_RESTRICT", msg, constraint=constraint)
            return _error_response(
                400,
                "FOREIGN_KEY_VIOLATION",
                "Referenced entity does not exist.",
                constraint=constraint,
            )

        if isinstance(orig, pg_errors.CheckViolation) or sqlstate == "23514":
            msg = CONSTRAINT_MESSAGES.get(
                constraint or "",
                getattr(diag, "message_primary", None) or "Data violates a database check constraint.",
            )
            return _error_response(422, "CHECK_VIOLATION", msg, constraint=constraint)

        if isinstance(orig, pg_errors.NotNullViolation) or sqlstate == "23502":
            col = getattr(diag, "column_name", None)
            msg = f"Required field '{col}' cannot be null." if col else "Missing required field."
            return _error_response(422, "NOT_NULL_VIOLATION", msg, constraint=constraint)

        return _error_response(
            400,
            "INTEGRITY_ERROR",
            getattr(diag, "message_primary", None) or "Database integrity constraint violated.",
            constraint=constraint,
        )

    @app.exception_handler(DBAPIError)
    async def dbapi_error_handler(_: Request, exc: DBAPIError) -> JSONResponse:
        orig = exc.orig
        diag = getattr(orig, "diag", None)
        sqlstate = getattr(orig, "sqlstate", None)
        primary_msg = getattr(diag, "message_primary", None) or str(orig)

        if isinstance(orig, pg_errors.RaiseException) or sqlstate == "P0001":
            lower = primary_msg.lower()
            status = 409 if ("already" in lower or "cannot be accepted" in lower) else 400
            return _error_response(status, "BUSINESS_RULE_VIOLATION", primary_msg)

        return _error_response(500, "DATABASE_ERROR", "An unexpected database error occurred.")
