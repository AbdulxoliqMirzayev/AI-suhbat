from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles


BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

load_dotenv(BASE_DIR / ".env")

from routers import api, websocket  # noqa: E402  load .env before OpenAI clients

app = FastAPI(title="Interview Assistant", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api.router)
app.include_router(websocket.router)
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/")
async def root() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "model": "gpt-5.5"}


def main() -> None:
    import uvicorn

    host = os.getenv("APP_HOST", "127.0.0.1")
    port = int(os.getenv("PORT") or os.getenv("APP_PORT", "7860"))
    display_host = "127.0.0.1" if host == "0.0.0.0" else host

    print("Interview Assistant ishga tushdi.")
    print(f"URL: http://{display_host}:{port}")
    print("Chrome yoki Edge brauzerida oching, MIC ON tugmasini bosing.")

    uvicorn.run("main:app", host=host, port=port, reload=False)


if __name__ == "__main__":
    main()
