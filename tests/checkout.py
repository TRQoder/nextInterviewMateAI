from playwright.sync_api import sync_playwright
import os
base=os.getenv('TEST_URL','http://localhost:3000')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--disable-dev-shm-usage'])
 p=b.new_page()
 p.set_default_timeout(10000)
 requests=[]
 def mock(r):
  url=r.request.url
  if url.startswith('https://checkout.razorpay.com/'):
   requests.append('script')
   if requests.count('script')==1:return r.abort()
   return r.fulfill(content_type='application/javascript',body='window.Razorpay=class{constructor(opts){window.options=opts}open(){window.opened=true}}')
  if not url.startswith(base):return r.abort()
  if url.endswith('/api/me'):return r.fulfill(json={'user':{'userId':'123','name':'Test'}})
  if url.endswith('/api/resume/get-resume'):return r.fulfill(json={'data':None})
  if url.endswith('/api/billing/create'):
   requests.append('order')
   if requests.count('order')==1:return r.fulfill(status=503,json={'message':'Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET'})
   return r.fulfill(json={'keyId':'rzp_test_mock','order':{'amount':19900,'currency':'INR','id':'order_mock'}})
  return r.continue_()
 p.route('**/*',mock)
 p.goto(base+'/billing')
 buy=p.get_by_role('button',name='Buy Now')
 buy.click()
 p.get_by_text('Razorpay could not load',exact=False).wait_for()
 buy.click()
 p.get_by_text('Set RAZORPAY_KEY_ID',exact=False).wait_for()
 buy.click()
 p.wait_for_function('window.opened===true')
 assert p.evaluate('options.key')=='rzp_test_mock' and p.evaluate('options.order_id')=='order_mock'
 p.evaluate('options.modal.ondismiss()')
 buy.wait_for()
 assert requests==['script','script','order','order']
 print('PASS blocked script, retry, config error, checkout.open, dismiss')
 b.close()
