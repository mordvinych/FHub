import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.cabinet import (
    CalculatorSnapshot,
    FinancialGoal,
    SavedDeposit,
    StrategyResult,
)
from app.models.finance import Deposit
from app.models.user import User, UserProfile, UserSession, UserTwoFactor
from app.schemas.auth import UserOut, UserProfileOut
from app.schemas.cabinet import (
    CabinetOverviewOut,
    CalculatorSnapshotCreateIn,
    CalculatorSnapshotOut,
    FinancialGoalCreateIn,
    FinancialGoalOut,
    FinancialGoalUpdateIn,
    ProfileUpdateIn,
    SaveDepositIn,
    SavedDepositOut,
    StrategyCreateIn,
    StrategyResultOut,
)
from app.schemas.finance import DepositOut

router = APIRouter(prefix="/cabinet", tags=["cabinet"])

MAX_SAVED_DEPOSITS = 50
MAX_STRATEGIES = 50
MAX_CALCULATIONS = 50
MAX_GOALS = 30


@router.get("/overview", response_model=CabinetOverviewOut)
def get_cabinet_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CabinetOverviewOut:
    """Return full personal cabinet payload for the authenticated user."""
    profile = db.get(UserProfile, current_user.id)
    if profile is None:
        profile = UserProfile(user_id=current_user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)

    two_factor = db.get(UserTwoFactor, current_user.id)
    two_factor_enabled = bool(two_factor and two_factor.is_enabled)

    saved_rows = db.execute(
        select(SavedDeposit, Deposit)
        .join(Deposit, Deposit.id == SavedDeposit.deposit_id)
        .where(SavedDeposit.user_id == current_user.id)
        .order_by(SavedDeposit.created_at.desc())
    ).all()
    saved_deposits = [
        SavedDepositOut(
            id=saved.id,
            deposit_id=saved.deposit_id,
            note=saved.note,
            created_at=saved.created_at,
            deposit=DepositOut.model_validate(deposit),
        )
        for saved, deposit in saved_rows
    ]

    strategies = list(
        db.scalars(
            select(StrategyResult)
            .where(StrategyResult.user_id == current_user.id)
            .order_by(StrategyResult.created_at.desc())
        ).all()
    )
    calculations = list(
        db.scalars(
            select(CalculatorSnapshot)
            .where(CalculatorSnapshot.user_id == current_user.id)
            .order_by(CalculatorSnapshot.created_at.desc())
        ).all()
    )
    goals = list(
        db.scalars(
            select(FinancialGoal)
            .where(FinancialGoal.user_id == current_user.id)
            .order_by(FinancialGoal.created_at.desc())
        ).all()
    )
    return CabinetOverviewOut(
        user=UserOut.model_validate(current_user),
        profile=UserProfileOut.model_validate(profile),
        two_factor_enabled=two_factor_enabled,
        saved_deposits=saved_deposits,
        strategy_results=[StrategyResultOut.model_validate(s) for s in strategies],
        calculator_snapshots=[CalculatorSnapshotOut.model_validate(c) for c in calculations],
        financial_goals=[FinancialGoalOut.model_validate(g) for g in goals],
        sessions=[],
    )


@router.patch("/profile", response_model=CabinetOverviewOut)
def update_profile(
    payload: ProfileUpdateIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CabinetOverviewOut:
    """Update user display name and personal financial profile."""
    profile = db.get(UserProfile, current_user.id)
    if profile is None:
        profile = UserProfile(user_id=current_user.id)
        db.add(profile)

    data = payload.model_dump(exclude_unset=True)
    if "full_name" in data:
        val = data["full_name"]
        current_user.full_name = val.strip() if val else None
        db.add(current_user)
    if "preferred_theme" in data and data["preferred_theme"] is not None:
        profile.preferred_theme = data["preferred_theme"]
    if "risk_profile" in data:
        profile.risk_profile = data["risk_profile"]
    if "monthly_income_rub" in data:
        profile.monthly_income_rub = data["monthly_income_rub"]
    if "monthly_expenses_rub" in data:
        profile.monthly_expenses_rub = data["monthly_expenses_rub"]

    db.add(profile)
    db.commit()
    return get_cabinet_overview(current_user=current_user, db=db)


@router.post("/deposits/{deposit_id}", response_model=SavedDepositOut, status_code=status.HTTP_201_CREATED)
def save_deposit(
    deposit_id: int,
    payload: SaveDepositIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SavedDepositOut:
    """Bookmark a deposit offer into the user's cabinet."""
    deposit = db.get(Deposit, deposit_id)
    if deposit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Вклад не найден")

    existing = db.scalar(
        select(SavedDeposit).where(
            SavedDeposit.user_id == current_user.id,
            SavedDeposit.deposit_id == deposit_id,
        )
    )
    if existing is not None:
        if payload.note is not None:
            existing.note = payload.note.strip() or None
            db.add(existing)
            db.commit()
            db.refresh(existing)
        return SavedDepositOut(
            id=existing.id,
            deposit_id=existing.deposit_id,
            note=existing.note,
            created_at=existing.created_at,
            deposit=DepositOut.model_validate(deposit),
        )

    saved_count = db.scalar(
        select(func.count(SavedDeposit.id)).where(SavedDeposit.user_id == current_user.id)
    ) or 0
    if saved_count >= MAX_SAVED_DEPOSITS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Достигнут лимит избранных вкладов ({MAX_SAVED_DEPOSITS})",
        )

    saved = SavedDeposit(
        user_id=current_user.id,
        deposit_id=deposit_id,
        note=payload.note.strip() if payload.note else None,
    )
    db.add(saved)
    db.commit()
    db.refresh(saved)
    return SavedDepositOut(
        id=saved.id,
        deposit_id=saved.deposit_id,
        note=saved.note,
        created_at=saved.created_at,
        deposit=DepositOut.model_validate(deposit),
    )


@router.delete("/deposits/{deposit_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_saved_deposit(
    deposit_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Remove a bookmarked deposit offer."""
    existing = db.scalar(
        select(SavedDeposit).where(
            SavedDeposit.user_id == current_user.id,
            SavedDeposit.deposit_id == deposit_id,
        )
    )
    if existing is not None:
        db.delete(existing)
        db.commit()


@router.post("/strategies", response_model=StrategyResultOut, status_code=status.HTTP_201_CREATED)
def save_strategy(
    payload: StrategyCreateIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StrategyResult:
    """Save a strategy recommendation result."""
    count = db.scalar(
        select(func.count(StrategyResult.id)).where(StrategyResult.user_id == current_user.id)
    ) or 0
    if count >= MAX_STRATEGIES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Достигнут лимит сохранённых стратегий ({MAX_STRATEGIES})",
        )

    record = StrategyResult(
        user_id=current_user.id,
        goal=payload.goal,
        amount_rub=payload.amount_rub,
        horizon_months=payload.horizon_months,
        liquidity=payload.liquidity,
        risk_attitude=payload.risk_attitude,
        profile_name=payload.profile_name,
        allocation_json=payload.allocation_json,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.delete("/strategies/{strategy_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_strategy(
    strategy_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete a saved strategy result."""
    record = db.scalar(
        select(StrategyResult).where(
            StrategyResult.id == strategy_id,
            StrategyResult.user_id == current_user.id,
        )
    )
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Стратегия не найдена")
    db.delete(record)
    db.commit()


@router.post(
    "/calculations",
    response_model=CalculatorSnapshotOut,
    status_code=status.HTTP_201_CREATED,
)
def save_calculation(
    payload: CalculatorSnapshotCreateIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CalculatorSnapshot:
    """Save a compound interest calculation snapshot."""
    count = db.scalar(
        select(func.count(CalculatorSnapshot.id)).where(
            CalculatorSnapshot.user_id == current_user.id
        )
    ) or 0
    if count >= MAX_CALCULATIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Достигнут лимит сохранённых расчётов ({MAX_CALCULATIONS})",
        )

    record = CalculatorSnapshot(
        user_id=current_user.id,
        title=payload.title.strip(),
        initial_amount_rub=payload.initial_amount_rub,
        monthly_contribution_rub=payload.monthly_contribution_rub,
        annual_rate_percent=payload.annual_rate_percent,
        term_months=payload.term_months,
        capitalization_mode=payload.capitalization_mode,
        final_total_rub=payload.final_total_rub,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.delete("/calculations/{snapshot_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_calculation(
    snapshot_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete a saved calculator snapshot."""
    record = db.scalar(
        select(CalculatorSnapshot).where(
            CalculatorSnapshot.id == snapshot_id,
            CalculatorSnapshot.user_id == current_user.id,
        )
    )
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Расчёт не найден")
    db.delete(record)
    db.commit()


@router.post("/goals", response_model=FinancialGoalOut, status_code=status.HTTP_201_CREATED)
def create_goal(
    payload: FinancialGoalCreateIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FinancialGoal:
    """Create a financial savings goal."""
    count = db.scalar(
        select(func.count(FinancialGoal.id)).where(FinancialGoal.user_id == current_user.id)
    ) or 0
    if count >= MAX_GOALS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Достигнут лимит финансовых целей ({MAX_GOALS})",
        )

    goal = FinancialGoal(
        user_id=current_user.id,
        title=payload.title.strip(),
        target_amount_rub=payload.target_amount_rub,
        current_amount_rub=payload.current_amount_rub,
        target_date=payload.target_date,
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


@router.patch("/goals/{goal_id}", response_model=FinancialGoalOut)
def update_goal(
    goal_id: uuid.UUID,
    payload: FinancialGoalUpdateIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FinancialGoal:
    """Update a financial savings goal progress or parameters."""
    goal = db.scalar(
        select(FinancialGoal).where(
            FinancialGoal.id == goal_id,
            FinancialGoal.user_id == current_user.id,
        )
    )
    if goal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Цель не найдена")

    data = payload.model_dump(exclude_unset=True)
    if "title" in data and data["title"] is not None:
        goal.title = data["title"].strip()
    if "target_amount_rub" in data and data["target_amount_rub"] is not None:
        goal.target_amount_rub = data["target_amount_rub"]
    if "current_amount_rub" in data and data["current_amount_rub"] is not None:
        goal.current_amount_rub = data["current_amount_rub"]
    if "target_date" in data:
        goal.target_date = data["target_date"]

    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


@router.delete("/goals/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_goal(
    goal_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete a financial savings goal."""
    goal = db.scalar(
        select(FinancialGoal).where(
            FinancialGoal.id == goal_id,
            FinancialGoal.user_id == current_user.id,
        )
    )
    if goal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Цель не найдена")
    db.delete(goal)
    db.commit()


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_session(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Revoke one of the user's active sessions."""
    session = db.scalar(
        select(UserSession).where(
            UserSession.id == session_id,
            UserSession.user_id == current_user.id,
        )
    )
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Сессия не найдена")
    if session.revoked_at is None:
        session.revoked_at = datetime.now(timezone.utc)
        db.add(session)
        db.commit()
