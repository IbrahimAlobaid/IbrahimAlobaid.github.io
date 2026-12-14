(() => {
  const root = document.querySelector('[data-assistant]');
  if (!root) return;

  const arabic = document.documentElement.lang === 'ar';
  const copy = arabic ? {
    checking: 'جارٍ التحقق من توفر الخدمة…',
    noChat: 'المحادثة المباشرة غير متاحة. اختر سؤالاً لعرض إجابته المنشورة.',
    noVoice: 'المكالمة غير متاحة حاليًا.',
    thinking: 'جارٍ البحث في المصادر المنشورة…',
    chatError: 'تعذّر جلب الإجابة. جرّب مرة أخرى.',
    busy: 'الخدمة مشغولة حاليًا. جرّب بعد قليل.',
    mic: 'اسمح باستخدام الميكروفون لبدء المكالمة…',
    connecting: 'جارٍ الاتصال…',
    connected: 'المكالمة متصلة. يمكنك التحدث بالعربية.',
    unsupported: 'تحتاج المكالمة إلى متصفح يدعم WebRTC وفتح الموقع عبر HTTPS.',
    voiceError: 'تعذّر تشغيل المكالمة. تأكد من إذن الميكروفون واتصالك، أو استخدم المحادثة الكتابية.',
    audio: 'اضغط زر التشغيل لسماع المكالمة.',
    ended: 'انتهت المكالمة.',
    limit: 'وصلت المكالمة إلى حد الأسئلة. يمكنك بدء مكالمة جديدة.',
    unmute: 'شغّل الميكروفون',
  } : {
    checking: 'Checking availability…',
    noChat: 'Live chat is offline. Choose a question to see its published answer.',
    noVoice: 'Voice calling is unavailable.',
    thinking: 'Checking published sources…',
    chatError: 'Could not get an answer. Please try again.',
    busy: 'The service is busy. Try again shortly.',
    mic: 'Allow microphone access to start the call…',
    connecting: 'Connecting…',
    connected: 'Call connected. You can speak in Arabic.',
    unsupported: 'Calling requires a browser with WebRTC and a secure HTTPS page.',
    voiceError: 'The call could not run. Check microphone access and your connection, or use text chat.',
    audio: 'Press play to hear the call.',
    ended: 'Call ended.',
    limit: 'This call reached its question limit. You can start a new call.',
    unmute: 'Unmute microphone',
  };

  const select = (name) => root.querySelector(`[data-${name}]`);
  const api = root.dataset.api.replace(/\/$/, '');
  const local = ['localhost', '127.0.0.1'].includes(location.hostname) && location.port === '5173';
  const base = api || (local ? `http://${location.hostname}:7860/api/assistant` : '');
  const form = select('chat-form');
  const input = form.querySelector('input');
  const prompts = [...select('chat-prompts').querySelectorAll('button')];
  const chatLog = select('chat-log');
  const chatStatus = select('chat-status');
  const callStatus = select('call-status');
  const start = select('call-start');
  const end = select('call-end');
  const mute = select('call-mute');
  const muteLabel = mute.textContent;
  const audio = select('call-audio');
  const caption = select('call-reply');
  let capabilities = {};
  let previous = '';
  let call = null;

  async function request(path, body, signal) {
    const response = await fetch(`${base}/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      signal,
      cache: 'no-store',
    });
    if (!response.ok) throw Object.assign(new Error('Assistant request failed'), { status: response.status });
    return response.json();
  }

  function enableChat(enabled) {
    for (const control of [input, form.querySelector('button'), ...prompts]) {
      control.disabled = !enabled;
    }
  }

  function renderReply(container, reply) {
    const paragraph = document.createElement('p');
    paragraph.dir = 'auto';
    paragraph.textContent = reply.text;
    container.append(paragraph);
    if (reply.sources.length) {
      const sources = document.createElement('ul');
      sources.className = 'assistant__sources';
      for (const source of reply.sources) {
        const link = document.createElement('a');
        link.className = 'link-u';
        link.href = source.url;
        link.textContent = source.label;
        const item = document.createElement('li');
        item.append(link);
        sources.append(item);
      }
      container.append(sources);
    }
  }

  async function initialize() {
    enableChat(false);
    start.disabled = true;
    chatStatus.textContent = callStatus.textContent = copy.checking;
    try {
      if (base) capabilities = await request('status', null, AbortSignal.timeout(5000));
    } catch {
      capabilities = {};
    }
    enableChat(capabilities.chat === true);
    if (!capabilities.chat) {
      form.hidden = true;
      for (const prompt of prompts) {
        prompt.disabled = !document.querySelector(prompt.dataset.answer);
      }
    }
    start.disabled = capabilities.voice !== true;
    chatStatus.textContent = capabilities.chat ? '' : copy.noChat;
    callStatus.textContent = capabilities.voice ? '' : copy.noVoice;
  }

  for (const prompt of prompts) {
    prompt.addEventListener('click', () => {
      if (!capabilities.chat) {
        const answer = document.querySelector(prompt.dataset.answer);
        const question = document.createElement('p');
        question.className = 'assistant__question';
        question.textContent = prompt.textContent;
        const response = document.createElement('p');
        response.textContent = answer.textContent;
        chatLog.replaceChildren(question, response);
        return;
      }
      input.value = prompt.textContent.trim();
      form.requestSubmit();
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || input.disabled) return;
    const message = document.createElement('p');
    message.className = 'assistant__question';
    message.dir = 'auto';
    message.textContent = question;
    chatLog.append(message);
    chatLog.scrollTop = chatLog.scrollHeight;
    input.value = '';
    enableChat(false);
    chatStatus.textContent = copy.thinking;
    try {
      const reply = await request('chat', {
        question, previous, language: arabic ? 'ar' : 'en',
      }, AbortSignal.timeout(17000));
      const bubble = document.createElement('div');
      renderReply(bubble, reply);
      chatLog.append(bubble);
      chatLog.scrollTop = chatLog.scrollHeight;
      previous = reply.sources.length ? question : '';
      chatStatus.textContent = '';
    } catch (error) {
      input.value = question;
      chatStatus.textContent = error.status === 429 ? copy.busy : copy.chatError;
    } finally {
      const focusWasLost = document.activeElement === document.body;
      enableChat(true);
      if (focusWasLost) input.focus({ preventScroll: true });
    }
  });

  function finish(session, message) {
    if (call !== session) return;
    call = null;
    clearTimeout(session.deadline);
    clearInterval(session.heartbeat);
    session.abort.abort();
    session.peer?.close();
    session.stream?.getTracks().forEach((track) => track.stop());
    audio.srcObject = null;
    audio.hidden = true;
    audio.controls = false;
    start.hidden = false;
    end.hidden = mute.hidden = true;
    mute.textContent = muteLabel;
    callStatus.textContent = message;
    if (document.activeElement === document.body && document.visibilityState === 'visible') {
      start.focus({ preventScroll: true });
    }
  }

  function gatherIce(peer, signal) {
    if (peer.iceGatheringState === 'complete') return Promise.resolve();
    return new Promise((resolve, reject) => {
      function settle(error) {
        clearTimeout(timeout);
        peer.removeEventListener('icegatheringstatechange', changed);
        signal.removeEventListener('abort', aborted);
        if (error) reject(error);
        else resolve();
      }
      function changed() {
        if (peer.iceGatheringState === 'complete') settle();
      }
      function aborted() {
        settle(signal.reason);
      }
      const timeout = setTimeout(() => settle(new Error('ICE gathering timed out')), 8000);
      peer.addEventListener('icegatheringstatechange', changed);
      if (signal.aborted) aborted();
      else signal.addEventListener('abort', aborted);
    });
  }

  start.addEventListener('click', async () => {
    if (call || !capabilities.voice) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) {
      callStatus.textContent = copy.unsupported;
      return;
    }
    const session = { abort: new AbortController(), ready: false };
    call = session;
    caption.replaceChildren();
    caption.hidden = true;
    start.hidden = true;
    end.hidden = false;
    end.focus();
    callStatus.textContent = copy.mic;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      if (call !== session) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      session.stream = stream;
      session.deadline = setTimeout(() => finish(session, copy.voiceError), 25000);
      callStatus.textContent = copy.connecting;
      const peer = new RTCPeerConnection({ iceServers: capabilities.iceServers ?? [] });
      session.peer = peer;
      for (const track of stream.getAudioTracks()) peer.addTrack(track, stream);

      peer.addEventListener('track', ({ track }) => {
        if (call !== session) return;
        audio.srcObject = new MediaStream([track]);
        audio.play().catch(() => {
          if (call !== session) return;
          audio.controls = true;
          audio.hidden = false;
          callStatus.textContent = copy.audio;
        });
      });
      peer.addEventListener('connectionstatechange', () => {
        if (['failed', 'closed', 'disconnected'].includes(peer.connectionState)) {
          finish(session, session.ready && peer.connectionState !== 'failed' ? copy.ended : copy.voiceError);
        }
      });
      const data = peer.createDataChannel('assistant');
      data.addEventListener('open', () => {
        if (call !== session) return;
        data.send('ping');
        session.heartbeat = setInterval(() => {
          if (data.readyState === 'open') data.send('ping');
        }, 1000);
      });
      data.addEventListener('message', ({ data: payload }) => {
        if (call !== session) return;
        let message;
        try { message = JSON.parse(payload); } catch { return; }
        if (message.type === 'ready') {
          session.ready = true;
          clearTimeout(session.deadline);
          session.deadline = setTimeout(() => finish(session, copy.ended), 180000);
          callStatus.textContent = audio.controls && audio.paused ? copy.audio : copy.connected;
          mute.hidden = false;
        } else if (message.type === 'reply') {
          caption.replaceChildren();
          renderReply(caption, message);
          caption.hidden = false;
        } else if (message.type === 'ended') {
          finish(session, copy.ended);
        } else if (message.type === 'error' || message.type === 'limit') {
          finish(session, message.type === 'limit' ? copy.limit : copy.voiceError);
        }
      });
      data.addEventListener('close', () => finish(session, session.ready ? copy.ended : copy.voiceError));
      await peer.setLocalDescription(await peer.createOffer());
      await gatherIce(peer, session.abort.signal);
      const answer = await request('offer', peer.localDescription.toJSON(), session.abort.signal);
      await peer.setRemoteDescription({ type: answer.type, sdp: answer.sdp });
    } catch (error) {
      finish(session, error.status === 429 ? copy.busy : copy.voiceError);
    }
  });

  end.addEventListener('click', () => finish(call, copy.ended));
  mute.addEventListener('click', () => {
    const [track] = call?.stream?.getAudioTracks() ?? [];
    if (!track) return;
    track.enabled = !track.enabled;
    mute.textContent = track.enabled ? muteLabel : copy.unmute;
  });
  window.addEventListener('pagehide', () => {
    if (call) finish(call, copy.ended);
  });

  initialize();
})();
