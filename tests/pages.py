from playwright.sync_api import sync_playwright
import os
base=os.getenv('TEST_URL','http://localhost:3000')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--disable-dev-shm-usage'])
 page=b.new_page()
 page.set_default_timeout(8000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  if not r.request.url.startswith(base):return r.abort()
  if '/api/' not in r.request.url:return r.continue_()
  path=r.request.url.split('/api/')[-1]
  if path=='me':
   if screen=='':return r.fulfill(status=401,json={})
   return r.fulfill(json={'user':{'userId':'test','name':'Tariq','email':'test@example.org','interviewCoin':150}})
  if path=='interview/all':return r.fulfill(json={'stats':{'totalQuestions':12,'averageScore':83,'totalInterviews':2,'completed':1},'interviews':[{'role':'Node.js Developer','_id':'a'*24,'status':'completed','overallScore':83,'type':'technical'},{'role':'Full Stack Developer','_id':'b'*24,'status':'in-progress'}],'technicalData':[{'skill':'Problem solving','score':81}],'hrData':[],'technicalCount':1,'hrCount':0})
  if path.startswith('interview/'):return r.fulfill(json={'interview':{'questions':[],'status':'completed','overallScore':90,'summary':'Sample'}})
  return r.fulfill(json={'data':[] if path=='roadmap/all' else None})
 page.route('**/*',route)
 for screen in ['','dashboard','interview','billing','scorer','roadmap','resume','interview/'+'a'*24+'/report']:
  page.goto(base+'/'+screen,wait_until='domcontentloaded')
  page.wait_for_function('document.body.innerText.trim().length>20')
  page.wait_for_timeout(450)
  print(screen,errors,flush=True)
  for w in [1366,820,390,320]:
   page.set_viewport_size({'width':w,'height':844})
   page.wait_for_timeout(65)
   width=page.evaluate('document.documentElement.scrollWidth')
   assert width<=w,(screen,w,width)
  if screen=='dashboard':
   page.get_by_label('Navigation and account').click()
   page.get_by_label('Close menu').click()
  if screen=='resume':
   page.get_by_role('button',name='Preview',exact=True).first.click()
   page.wait_for_timeout(350)
   print('preview',page.evaluate('document.documentElement.scrollWidth'))
 assert not errors,errors
 b.close()
