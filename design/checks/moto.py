"""Local, in-memory DynamoDB protocol emulator. No listening port or AWS keys."""
import sys
import json
import base64
from moto.moto_server.werkzeug_app import create_backend_app
app = create_backend_app("dynamodb")
with app.test_client() as client:
    for line in sys.stdin:
        req = json.loads(line)
        r = client.post("/", data=base64.b64decode(req["body"]), headers=req["headers"], base_url="https://dynamodb.ap-south-1.amazonaws.com")
        print(json.dumps({"statusCode":r.status_code,"headers":dict(r.headers),"body":base64.b64encode(r.data).decode()}),flush=True)
