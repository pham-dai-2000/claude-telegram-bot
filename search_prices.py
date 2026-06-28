import urllib.request
import urllib.parse
import re
import json

def ddg_search(query):
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
    url = 'https://html.duckduckgo.com/html/?' + urllib.parse.urlencode({'q': query})
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req) as response:
            html = response.read().decode('utf-8')
            return html
    except Exception as e:
        return str(e)

# Search for gold ring price
gold_html = ddg_search("giá vàng nhẫn 1 chỉ hôm nay")
# Search for silver price
silver_html = ddg_search("giá bạc 1 lượng hôm nay")

# Let's save them to check or write a parser
with open("gold.html", "w", encoding="utf-8") as f:
    f.write(gold_html)
with open("silver.html", "w", encoding="utf-8") as f:
    f.write(silver_html)

print("Searches saved.")
