import http.server
import socketserver
import webbrowser
import threading
import time

PORT = 8000

class MyHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        # Silence default server console logs for cleaner output
        pass

def open_browser():
    # Wait a moment for server to spin up
    time.sleep(1)
    url = f"http://localhost:{PORT}"
    print(f"Opening browser at {url}...")
    webbrowser.open(url)

if __name__ == "__main__":
    handler = MyHandler
    
    # Start browser thread
    threading.Thread(target=open_browser, daemon=True).start()
    
    print(f"Starting local server on port {PORT}...")
    print("Press Ctrl+C to stop the server.")
    
    with socketserver.TCPServer(("", PORT), handler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopping server. Goodbye!")
            httpd.shutdown()
