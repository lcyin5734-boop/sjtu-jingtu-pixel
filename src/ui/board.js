export function renderBoard(container) {
  container.innerHTML = `
    <form class="section-card" style="max-width:640px;margin:16px auto;display:grid;gap:14px">
      <label for="feedback-text"><strong>想告诉我们什么？</strong></label>
      <p style="margin:0;line-height:1.65">发现竞赛信息有误，或有改进建议？欢迎告诉我们。反馈仅供网站维护者在后台查看，请勿填写密码、学号等敏感信息。</p>
      <textarea id="feedback-text" required maxlength="1000" rows="7" placeholder="例如：请补充竞赛名称、页面位置和需要更正的内容…" style="width:100%;box-sizing:border-box;resize:vertical;padding:12px;font:inherit;line-height:1.6;color:#202e43;background:#fffdf4;border:2px solid #31445d"></textarea>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
        <span data-count>0 / 1000</span>
        <button class="px-btn px-btn-blue" type="submit" disabled>提交反馈</button>
      </div>
      <div role="status" aria-live="polite"></div>
    </form>`;
  const form = container.querySelector('form');
  const input = form.querySelector('textarea');
  const button = form.querySelector('button');
  const status = form.querySelector('[role=status]');
  const endpoint = 'https://1304898346-6frwe2fwj8.ap-shanghai.tencentscf.com/feedback';
  async function connect() {
    input.disabled = true;
    status.textContent = '正在连接反馈服务…';
    try {
      const response = await fetch(endpoint + '/ready', {
        credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(16000)
      });
      if (!response.ok || !(await response.json()).ready) throw Error();
      input.disabled = false;
      status.textContent = '';
      update();
    } catch {
      status.textContent = '反馈服务暂时不可用，请稍后重试。';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'px-btn px-btn-sm';
      retry.textContent = '重新连接';
      retry.onclick = connect;
      status.append(retry);
    }
  }
  connect();
  function update() {
    form.querySelector('[data-count]').textContent = input.value.length + ' / 1000';
    button.disabled = input.readOnly || !input.value.trim();
  }
  input.oninput = () => { status.textContent = ''; update(); };
  form.onsubmit = async event => {
    event.preventDefault();
    if (input.disabled || input.readOnly || !input.value.trim()) return;
    input.readOnly = true;
    update();
    status.textContent = '正在提交…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: input.value.trim() }),
        credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(15000)
      });
      if (response.status !== 201 || !(await response.json()).ok) throw Error();
      input.value = '';
      status.textContent = '已收到你的反馈，谢谢！';
    } catch {
      status.textContent = '未能确认提交成功，请检查网络后重试。';
    } finally {
      input.readOnly = false;
      update();
    }
  };
}
