from __future__ import annotations

import os
import threading
import webbrowser
from pathlib import Path

from dotenv import load_dotenv

from web_app import create_app


def main() -> None:
    base_dir = Path(__file__).resolve().parent
    load_dotenv(base_dir / ".env")

    is_cloud = bool(os.getenv("RAILWAY_ENVIRONMENT") or os.getenv("PORT"))
    host = os.getenv("APP_HOST", "0.0.0.0" if is_cloud else "127.0.0.1")
    port = int(os.getenv("PORT") or os.getenv("APP_PORT", "7860"))
    display_host = "127.0.0.1" if host == "0.0.0.0" else host
    url = f"http://{display_host}:{port}"

    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key or api_key == "sk-your-key-here":
        print("Diqqat: .env faylda OPENAI_API_KEY hali sozlanmagan.")
        print("Sahifa ochiladi, lekin GPT javob uchun API key kerak bo'ladi.")

    app = create_app()

    should_open_browser = os.getenv("OPEN_BROWSER", "0" if is_cloud else "1") == "1"
    if should_open_browser:
        threading.Timer(1.0, lambda: webbrowser.open(url)).start()

    print("Interview Assistant web UI ishga tushdi.")
    print(f"URL: {url}")
    print("Brauzerda START MIC tugmasini bosing va HR savolini eshittiring.")
    app.run(host=host, port=port, debug=False, threaded=True)


if __name__ == "__main__":
    main()
