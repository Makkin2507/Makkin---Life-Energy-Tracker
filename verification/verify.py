from playwright.sync_api import sync_playwright

def verify_app(page):
    # Port changed to 3002 as per logs
    page.goto("http://localhost:3002")
    # Take screenshot immediately to see what's happening
    page.screenshot(path="verification/app.png")

if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        try:
            verify_app(page)
        finally:
            browser.close()
