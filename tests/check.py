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
  q={'question':'Explain React','difficulty':'easy','timer':30}
  if path=='me':return r.fulfill(json={'user':{'userId':'test','name':'Tariq'}})
  if path=='interview/'+id:return r.fulfill(json={'interview':{'_id':id,'questions':[q,q],'currentQuestion':0,'status':'in-progress'}})
  if path=='interview/transcribe':
   clip=r.request.post_data_buffer
   print('Clip bytes',len(clip),r.request.headers['content-type'])
   assert len(clip)>128 and r.request.headers['x-interview-id']==id
   if calls.count(path)==1:return r.fulfill(status=503,json={'message':'Simulated outage'})
   return r.fulfill(json={'text':'My answer'})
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
  click('Start with audio')
  page.wait_for_timeout(1200)
  assert '30s' in page.locator('body').inner_text()
  page.evaluate('say.onend()')
  click('Microphone')
  page.get_by_text('Stop & transcribe',exact=True).wait_for()
  page.wait_for_timeout(1200)
  assert page.get_by_role('button',name='Submit Answer').is_disabled()
  click('Stop & transcribe')
  click('Retry clip')
  page.get_by_text('Transcript added',exact=False).wait_for()
  click('Replay question')
  click('Skip audio')
  page.evaluate("void (navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('denied','NotAllowedError')})")
  click('Microphone')
  page.get_by_text('Allow mic access',exact=False).wait_for()
  page.evaluate("delete navigator.mediaDevices.getUserMedia")
  assert page.locator('textarea').input_value()=='My answer'
  click('Camera')
  page.wait_for_timeout(800)
  print('camera streams',page.locator('video').count())
  click('Camera')
  click('Submit Answer')
  page.get_by_role('button',name='Retry').wait_for()
  assert page.locator('textarea').input_value()=='My answer'
  page.evaluate("document.querySelector('textarea').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true}));document.querySelector('textarea').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true}))")
  page.get_by_text('Skip audio').wait_for()
  page.evaluate('say.onend()')
  page.get_by_text('Explain Node',exact=True).first.wait_for()
  page.evaluate('say.onerror()')
  page.get_by_text('Audio unavailable',exact=False).wait_for()
  assert len(answers)==2 and calls.count('interview/'+id)==1
  assert page.locator('textarea').input_value()==''
  page.set_viewport_size({'width':390,'height':844})
  page.wait_for_timeout(400)
  print('mobile width',page.evaluate('document.documentElement.scrollWidth'))
  assert not errors,errors
  print('PASS',calls,answers)
 except:
  print(errors,calls,answers,page.locator('body').inner_text()[:600])
  raise
 finally:b.close()
