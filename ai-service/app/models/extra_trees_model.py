from sklearn.ensemble import ExtraTreesRegressor
from app.models.base import ResidualReturnModel


class ExtraTreesModel(ResidualReturnModel):
    def __init__(self):
        self.model = ExtraTreesRegressor(
            n_estimators=150,
            max_depth=6,
            min_samples_leaf=5,
            random_state=42,
            n_jobs=-1,
        )
        self.name = "extra_trees"
