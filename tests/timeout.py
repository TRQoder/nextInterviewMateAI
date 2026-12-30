from playwright.sync_api import sync_playwright
import os
base=os.getenv('TEST_URL','http://localhost:3000')
id='a'*24
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 page=b.new_page()
 page.set_default_timeout(7000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 calls=[];answers=[]
 def route(r):
  path=r.request.url.split('/api/')[-1];calls.append(path)
  q={'question':'Explain React','difficulty':'easy','timer':2}
  if path=='me':return r.fulfill(json={'user':{'userId':'test','name':'Tariq'}})
  if path=='interview/'+id:return r.fulfill(json={'interview':{'_id':id,'questions':[q,q],'currentQuestion':0,'status':'in-progress'}})
  if path=='interview/answer':
   answers.append(r.request.post_data_json)
   if len(answers)==1:return r.fulfill(status=500,json={})
   return r.fulfill(json={'currentQuestion':1,'question':dict(q,question='Explain Node'),'feedback':{'feedback':'Good answer'}})
  r.fulfill(json={})
 page.route('**/api/**',route)
 page.add_init_script("""window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;
 Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],speak(u){window.say=u;u.onstart()},cancel(){},resume(){}}})
 window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
 """)
 def click(name):page.get_by_role('button',name=name,exact=True).click()
 try:
  page.goto(base+'/interview/'+id)
  click('Text only')
  page.locator('textarea').fill('Timed submission')
  page.get_by_role('button',name='Retry').wait_for()
  page.wait_for_timeout(1100)
  assert len(answers)==1 and answers[0]['answer']=='Timed submission'
  click('Retry')
  page.get_by_text('Explain Node',exact=True).wait_for()
  assert len(answers)==2 and not errors
  print('PASS timeout, retry, text mode')
 finally:b.close()
