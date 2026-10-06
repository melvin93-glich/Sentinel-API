import pytest
from services.ml_service import MLService, FEATURE_FIELDS
from services.synthetic_data import generate_synthetic_rows


class FakeCollection:
    def __init__(self):
        self.docs = []

    def insert_one(self, doc):
        doc_copy = dict(doc)
        if "_id" not in doc_copy:
            doc_copy["_id"] = str(len(self.docs) + 1)
        self.docs.append(doc_copy)
        return type("Result", (), {"inserted_id": doc_copy["_id"]})()

    def find_one(self, filter_dict, projection=None):
        for doc in self.docs:
            match = True
            for k, v in filter_dict.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                res = dict(doc)
                if projection and "_id" in projection and projection["_id"] == 0:
                    res.pop("_id", None)
                return res
        return None

    def update_many(self, filter_dict, update_dict):
        count = 0
        set_vals = update_dict.get("$set", {})
        for doc in self.docs:
            match = True
            for k, v in filter_dict.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                doc.update(set_vals)
                count += 1
        return type("Result", (), {"modified_count": count})()


class FakeMongo:
    def __init__(self):
        self.db = type("DB", (), {"ml_models": FakeCollection()})()


def test_ml_service_insufficient_rows(tmp_path):
    mongo = FakeMongo()
    service = MLService(mongo, tmp_path)
    rows = generate_synthetic_rows(count=49)
    with pytest.raises(ValueError, match="At least 50 feature rows are required"):
        service.train("owner_1", rows)


def test_ml_service_predict_untrained(tmp_path):
    mongo = FakeMongo()
    service = MLService(mongo, tmp_path)
    res = service.predict("owner_1", {f: 10 for f in FEATURE_FIELDS})
    assert res["available"] is False
    assert res["anomaly"] is False
    assert res["score"] is None


def test_ml_service_user_isolation(tmp_path):
    mongo = FakeMongo()
    service = MLService(mongo, tmp_path)
    rows = generate_synthetic_rows(count=100)
    
    # Train owner_1 only
    service.train("owner_1", rows)

    res_1 = service.predict("owner_1", {f: 10 for f in FEATURE_FIELDS})
    assert res_1["available"] is True

    res_2 = service.predict("owner_2", {f: 10 for f in FEATURE_FIELDS})
    assert res_2["available"] is False


def test_ml_service_sha256_mismatch(tmp_path):
    mongo = FakeMongo()
    service = MLService(mongo, tmp_path)
    rows = generate_synthetic_rows(count=60)
    service.train("owner_1", rows)

    # Tamper with the saved model binary on disk
    model_path = service._get_model_path("owner_1")
    model_path.write_bytes(b"tampered binary content")

    # Clear memory cache so it forces a disk reload
    service._models.clear()

    res = service.predict("owner_1", {f: 10 for f in FEATURE_FIELDS})
    assert res["available"] is False
