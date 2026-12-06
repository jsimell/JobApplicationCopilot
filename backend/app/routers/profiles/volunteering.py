from fastapi import APIRouter, Depends, HTTPException
from psycopg.errors import ForeignKeyViolation

from app import database
from app.routers.profiles.dependencies import (
    PositivePathId,
    ensure_profile_exists,
)
from app.models import Volunteering, VolunteeringCreate, VolunteeringResponse

router = APIRouter()


@router.post(
    "/profiles/{profile_id}/volunteering",
    status_code=201,
    response_model=VolunteeringResponse,
)
def create_volunteering_experience(
    profile_id: PositivePathId,
    volunteering_experience: VolunteeringCreate,
):
    try:
        return database.create_volunteering_experience(
            profile_id,
            **volunteering_experience.model_dump()
        )
    except ForeignKeyViolation:
        raise HTTPException(
            status_code=404,
            detail="Profile not found"
        )


@router.get(
    "/profiles/{profile_id}/volunteering",
    response_model=list[VolunteeringResponse],
)
def get_volunteering_experiences(
    profile_id: PositivePathId,
    _: None = Depends(ensure_profile_exists),
):
    return database.get_volunteering_experiences(profile_id)


@router.patch("/volunteering/{volunteering_id}", response_model=VolunteeringResponse)
def update_volunteering(
    volunteering_id: PositivePathId,
    volunteering: Volunteering,
):
    fields = volunteering.model_dump(exclude_unset=True)
    existing = database.get_volunteering_experience(volunteering_id)
    if existing is None:
        raise HTTPException(
            status_code=404, detail="Volunteering experience not found")

    start_date = fields.get("start_date", existing["start_date"])
    end_date = fields.get("end_date", existing["end_date"])
    if end_date is not None and end_date < start_date:
        raise HTTPException(
            status_code=422,
            detail="end_date must be on or after start_date",
        )

    updated = database.update_volunteering(volunteering_id, **fields)
    if updated is None:
        raise HTTPException(
            status_code=404, detail="Volunteering experience not found")
    return updated


@router.delete("/volunteering/{volunteering_id}", status_code=204)
def delete_volunteering(volunteering_id: PositivePathId):
    deleted = database.delete_volunteering(volunteering_id)
    if deleted is None:
        raise HTTPException(
            status_code=404, detail="Volunteering experience not found")
