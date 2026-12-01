from catboost import CatBoostRegressor
from app.models.base import ResidualReturnModel


class CatBoostModel(ResidualReturnModel):
    def __init__(self):
        self.model = CatBoostRegressor(
            iterations=150,
            learning_rate=0.03,
            depth=4,
            l2_leaf_reg=5.0,
            random_seed=42,
            verbose=0,
            allow_writing_files=False,
        )
        self.name = "catboost"
