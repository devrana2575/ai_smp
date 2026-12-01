from sklearn.ensemble import RandomForestRegressor
from app.models.base import ResidualReturnModel


class RandomForestModel(ResidualReturnModel):
    def __init__(self):
        self.model = RandomForestRegressor(
            n_estimators=150,
            max_depth=6,
            min_samples_leaf=5,
            random_state=42,
            n_jobs=-1,
        )
        self.name = "random_forest"
