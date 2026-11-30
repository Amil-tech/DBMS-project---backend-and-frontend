from fastapi import APIRouter

from app.api.v1 import (
    agents,
    analytics,
    clients,
    contracts,
    health,
    listings,
    offers,
    payments,
    properties,
    reference,
    viewings,
)

api_v1_router = APIRouter(prefix="/api/v1")
api_v1_router.include_router(health.router)
api_v1_router.include_router(reference.router)
api_v1_router.include_router(agents.router)
api_v1_router.include_router(clients.router)
api_v1_router.include_router(properties.router)
api_v1_router.include_router(listings.router)
api_v1_router.include_router(viewings.router)
api_v1_router.include_router(offers.router)
api_v1_router.include_router(contracts.router)
api_v1_router.include_router(payments.router)
api_v1_router.include_router(analytics.router)
