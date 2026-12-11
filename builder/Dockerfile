FROM node:24-bookworm-slim

RUN npm install --global opencode-ai@1.18.33 \
    && npm cache clean --force

RUN useradd --create-home --uid 10001 builder \
    && mkdir -p /work \
    && chown builder:builder /work \
    && chmod 1777 /home/builder

USER builder

ENV HOME=/home/builder
WORKDIR /work
