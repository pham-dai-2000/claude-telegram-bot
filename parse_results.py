from bs4 import BeautifulSoup
import re

def parse_html(filename):
    print(f"=== Results for {filename} ===")
    with open(filename, "r", encoding="utf-8") as f:
        html = f.read()
    soup = BeautifulSoup(html, "html.parser")
    results = soup.find_all("a", class_="result__snippet")
    for r in results[:10]:
        print(r.get_text().strip())
        print("-" * 40)

try:
    import bs4
except ImportError:
    import subprocess
    subprocess.run(["uv", "pip", "install", "beautifulsoup4"])

parse_html("gold.html")
parse_html("silver.html")
