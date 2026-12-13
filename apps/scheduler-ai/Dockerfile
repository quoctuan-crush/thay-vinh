FROM python:3.13-slim-bookworm
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 OPENBLAS_NUM_THREADS=1
COPY apps/scheduler-ai/requirements.txt ./apps/scheduler-ai/requirements.txt
RUN pip install --no-cache-dir --disable-pip-version-check -r apps/scheduler-ai/requirements.txt
COPY apps/scheduler-ai/run.py ./apps/scheduler-ai/run.py
COPY apps/scheduler-ai/src ./apps/scheduler-ai/src
COPY packages/exam-core/src ./packages/exam-core/src
COPY packages/rl-policy/src ./packages/rl-policy/src
COPY ml/registry ./ml/registry
USER 65532:65532
EXPOSE 8000
CMD ["python", "apps/scheduler-ai/run.py"]
