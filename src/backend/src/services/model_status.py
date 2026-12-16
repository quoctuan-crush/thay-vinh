"""Report the availability of the validated numerical policy to the NestJS worker bridge."""
import json

from .rl_policy import model_status

if __name__ == "__main__":
    print(json.dumps(model_status()))
