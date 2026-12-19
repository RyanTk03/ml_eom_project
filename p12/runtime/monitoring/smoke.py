"""End-to-end runtime check (run after both tracking jobs have succeeded)."""
import json
import time
from urllib.parse import urlencode
from urllib.request import Request,urlopen

def api(url,payload=None):
    req=Request(url,data=None if payload is None else json.dumps(payload).encode(),
                headers={"Content-Type":"application/json"})
    with urlopen(req,timeout=5) as response:
        return json.load(response)

def query(expr,base):
    return api(base+"?"+urlencode({"query":expr}))["data"]["result"]

for port,project,width in [(18101,"demo-a",30),(18102,"demo-b",64)]:
    model=f"http://localhost:{port}"
    assert api(model+"/health")=={"project":project,"status":"ready"}
    assert api(model+"/predict",{"features":[0.0]*width})["prediction"] in (0,1)

sources=["http://localhost:19091/api/v1/query",
         "http://localhost:13001/api/datasources/proxy/uid/p12-prom/api/v1/query"]
for base in sources:
    for attempt in range(12):
        try:
            series=query('p12_predictions_total{job="models-p12",outcome="ok"}',base)
            assert {row["metric"]["project"] for row in series if float(row["value"][1])>=1}=={"demo-a","demo-b"}
            break
        except (AssertionError, OSError, KeyError):
            if attempt==11: raise
            time.sleep(5)
assert len(api("http://localhost:13001/api/dashboards/uid/p12-two-projects")["dashboard"]["panels"])==3
for project in ("demo-a","demo-b"):
    base="http://localhost:15000/api/2.0/mlflow"
    exp=api(base+"/experiments/get-by-name?"+urlencode({"experiment_name":project}))["experiment"]
    runs=api(base+"/runs/search",{"experiment_ids":[exp["experiment_id"]],"max_results":5})["runs"]
    assert any(r["info"]["status"]=="FINISHED" and
               {m["key"] for m in r["data"]["metrics"]}>={"accuracy","f1","roc_auc"} for r in runs)
print("PASS: both model APIs, Prometheus, Grafana datasource and dashboard, and two MLflow experiments.")
