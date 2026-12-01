from xgboost import XGBRegressor
from app.models.base import ResidualReturnModel


class XGBoostModel(ResidualReturnModel):
    def __init__(self):
        self.model = XGBRegressor(
            n_estimators=100,
            max_depth=3,
            learning_rate=0.05,
            reg_lambda=5.0,
            random_state=42,
            verbosity=0,
        )
        self.name = "xgboost"
