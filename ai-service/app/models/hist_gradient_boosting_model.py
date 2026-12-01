from sklearn.ensemble import HistGradientBoostingRegressor
from app.models.base import ResidualReturnModel


class HistGradientBoostingModel(ResidualReturnModel):
    def __init__(self):
        self.model = HistGradientBoostingRegressor(
            max_iter=100,
            max_depth=4,
            learning_rate=0.05,
            l2_regularization=1.0,
            random_state=42,
        )
        self.name = "hist_gradient_boosting"
