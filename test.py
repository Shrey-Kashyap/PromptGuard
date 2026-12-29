from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile
ext=str(Path(__file__).resolve().parent/'extension')
with sync_playwright() as pw,tempfile.TemporaryDirectory() as profile:
 c=pw.chromium.launch_persistent_context(profile,channel='chromium',headless=True,args=['--disable-extensions-except='+ext,'--load-extension='+ext])
 p=c.new_page()
 sent=[]
 def route(r):
  if r.request.url.endswith('/send'):
   sent.append(r.request.post_data)
   r.fulfill(body='ok')
  else:r.fulfill(content_type='text/html',body="""<form><div contenteditable=true id=prompt-textarea></div><button data-testid=send-button>Send</button></form><script>document.querySelector('form').onsubmit=e=>{e.preventDefault();fetch('/send',{method:'POST',body:document.querySelector('div').innerText})}</script>""")
 p.route('**/*',route)
 p.goto('https://chatgpt.com/')
 d=p.locator('#prompt-textarea')
 for raw,expected,key in [('a@example.com a@example.com','[Email_1] [Email_1]',False),('password=demo123 a@example.com','password=[Secret_1] [Email_1]',True),('hello','hello',False),('+1 202-555-0100','[Phone_1]',True)]:
  d.fill(raw)
  before=len(sent)
  if key:d.press('Enter')
  else:p.locator('button').click()
  p.wait_for_timeout(350)
  assert sent[before:]==[expected],sent
 d.fill('a@example.com')
 d.press('Shift+Enter')
 p.wait_for_timeout(200)
 assert len(sent)==4
 print('PASS',sent)
 c.close()
