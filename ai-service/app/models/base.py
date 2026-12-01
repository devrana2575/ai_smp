import numpy as np
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# Column index of "Close" in FeatureEngineering.FEATURE_COLUMNS.
CLOSE_COL_INDEX = 3


class BaseStockModel:
    """Shared training, prediction, and evaluation helpers for regression models."""

    def train(self, X_train: np.ndarray, y_train: np.ndarray):
        self.model.fit(X_train, y_train)

    def predict(self, X: np.ndarray) -> np.ndarray:
        return self.model.predict(X)

    def evaluate(self, X_test: np.ndarray, y_test: np.ndarray) -> dict:
        predictions = self.predict(X_test)
        return self.calculate_metrics(y_test, predictions)

    def calculate_metrics(self, y_true: np.ndarray, y_pred: np.ndarray) -> dict:
        mae = mean_absolute_error(y_true, y_pred)
        mse = mean_squared_error(y_true, y_pred)
        rmse = np.sqrt(mse)
        r2 = r2_score(y_true, y_pred)
        mape = np.mean(np.abs((y_true - y_pred) / np.maximum(np.abs(y_true), 1e-8))) * 100

        return {
            "mae": round(float(mae), 4),
            "mse": round(float(mse), 4),
            "rmse": round(float(rmse), 4),
            "r2_score": round(float(r2), 4),
            "mape": round(float(mape), 4),
        }


class ResidualReturnModel(BaseStockModel):
    """Predicts next-day percentage return relative to Close so tree models generalize across price levels."""

    def train(self, X_train: np.ndarray, y_train: np.ndarray):
        close = np.maximum(X_train[:, CLOSE_COL_INDEX], 1e-8)
        y_return = (y_train - close) / close
        self.model.fit(X_train, y_return)

    def predict(self, X: np.ndarray) -> np.ndarray:
        close = X[:, CLOSE_COL_INDEX]
        predicted_return = self.model.predict(X)
        return close * (1.0 + predicted_return)
