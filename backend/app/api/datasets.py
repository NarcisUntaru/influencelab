from fastapi import APIRouter

from app.datasets import DATASETS
from app.models.schemas import DatasetInfo

router = APIRouter(prefix="/api/datasets", tags=["seturi de date"])


@router.get("", response_model=list[DatasetInfo])
def list_datasets() -> list[DatasetInfo]:
    """Lista seturilor de date incluse."""
    return [DatasetInfo(id=d.id, name=d.name, description=d.description) for d in DATASETS.values()]
