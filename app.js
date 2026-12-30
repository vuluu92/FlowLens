(() => {
  const STORAGE_KEY = 'flowlens_gemini_key';
  const SAMPLE_URL = 'https://www.vuluu-education.com/';
  const GEMINI_ENDPOINT =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

  const MARKER_1 = '===TAB_1_AUDIT===';
  const MARKER_2 = '===TAB_2_DESIGN_SYSTEM===';
  const MARKER_3 = '===TAB_3_VIBECODE_PROMPTS===';

  // DOM Elements
  const tabSourceUrl = document.getElementById('tabSourceUrl');
  const tabSourceManual = document.getElementById('tabSourceManual');
  const panelSourceUrl = document.getElementById('panelSourceUrl');
  const panelSourceManual = document.getElementById('panelSourceManual');
  const urlInput = document.getElementById('urlInput');
  const manualInput = document.getElementById('manualInput');
  const goalSelect = document.getElementById('goalSelect');
  const apiKeyInput = document.getElementById('apiKeyInput');
  const toggleKeyBtn = document.getElementById('toggleKeyBtn');
  const analyzeBtn = document.getElementById('analyzeBtn');
  const errorBox = document.getElementById('errorBox');
  const errorMessage = document.getElementById('errorMessage');
  const statusBox = document.getElementById('statusBox');
  const statusText = document.getElementById('statusText');
  const stepBar1 = document.getElementById('stepBar1');
  const stepBar2 = document.getElementById('stepBar2');
  const stepBar3 = document.getElementById('stepBar3');

  const emptyState = document.getElementById('emptyState');
  const resultsState = document.getElementById('resultsState');
  const trySampleBtn = document.getElementById('trySampleBtn');
  const shareBtn = document.getElementById('shareBtn');
  const copyTabBtn = document.getElementById('copyTabBtn');
  const downloadAllBtn = document.getElementById('downloadAllBtn');

  const resultTabBtns = document.querySelectorAll('.result-tab-btn');
  const tabContents = {
    1: document.getElementById('tabContent1'),
    2: document.getElementById('tabContent2'),
    3: document.getElementById('tabContent3'),
  };

  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toastMessage');

  // App State
  let sourceMode = 'url'; // 'url' | 'manual'
  let activeResultTab = 1;
  let parsedSections = { 1: '', 2: '', 3: '' };
  let lastSourceLabel = '';
  let toastTimer = null;

  // Configure Marked.js
  if (window.marked) {
    window.marked.setOptions({
      breaks: true,
      gfm: true,
    });
  }

  // Restore saved Gemini API Key
  try {
    const savedKey = localStorage.getItem(STORAGE_KEY);
    if (savedKey) {
      apiKeyInput.value = savedKey;
    }
  } catch {
    // Ignore storage access errors in restricted modes
  }

  apiKeyInput.addEventListener('input', () => {
    try {
      localStorage.setItem(STORAGE_KEY, apiKeyInput.value.trim());
    } catch {
      // Ignore storage errors
    }
  });

  // Toggle API Key visibility
  toggleKeyBtn.addEventListener('click', () => {
    const isPassword = apiKeyInput.type === 'password';
    apiKeyInput.type = isPassword ? 'text' : 'password';
  });

  // Source Mode Switching
  function setSourceMode(mode) {
    sourceMode = mode;
    if (mode === 'url') {
      tabSourceUrl.className =
        'py-2 px-3 rounded-lg text-sm font-semibold bg-white text-emerald-800 shadow-sm transition cursor-pointer';
      tabSourceManual.className =
        'py-2 px-3 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 transition cursor-pointer';
      panelSourceUrl.classList.remove('hidden');
      panelSourceManual.classList.add('hidden');
    } else {
      tabSourceManual.className =
        'py-2 px-3 rounded-lg text-sm font-semibold bg-white text-emerald-800 shadow-sm transition cursor-pointer';
      tabSourceUrl.className =
        'py-2 px-3 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 transition cursor-pointer';
      panelSourceManual.classList.remove('hidden');
      panelSourceUrl.classList.add('hidden');
    }
  }

  tabSourceUrl.addEventListener('click', () => setSourceMode('url'));
  tabSourceManual.addEventListener('click', () => setSourceMode('manual'));

  // Toast helper
  function showToast(msg) {
    toastMessage.textContent = msg;
    toast.classList.remove('hidden');
    toast.classList.add('flex');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
      toast.classList.remove('flex');
    }, 2800);
  }

  // Share tool button
  shareBtn.addEventListener('click', async () => {
    const shareText = `Tặng bạn công cụ FlowLens — UI Audit & Vibecode Studio (miễn phí từ VuLuu Education) để chấm điểm UI/UX và tạo prompt dựng lại web hiện đại:\n${window.location.href}`;
    try {
      await navigator.clipboard.writeText(shareText);
      showToast('Đã copy link quà tặng!');
    } catch {
      showToast('Không thể truy cập clipboard. Bạn hãy copy trực tiếp trên thanh địa chỉ nhé!');
    }
  });

  // Sample URL button
  trySampleBtn.addEventListener('click', () => {
    setSourceMode('url');
    urlInput.value = SAMPLE_URL;
    urlInput.focus();
    hideError();
    showToast('Đã điền URL mẫu vuluu-education.com');
  });

  // Error helpers
  function showError(msg) {
    errorMessage.textContent = msg;
    errorBox.classList.remove('hidden');
  }

  function hideError() {
    errorBox.classList.add('hidden');
    errorMessage.textContent = '';
  }

  // Step progress helpers
  function setStep(step) {
    statusBox.classList.remove('hidden');
    if (step === 1) {
      statusText.textContent = 'Bước 1/3: Đang bóc tách cấu trúc trang';
      stepBar1.className = 'h-1.5 rounded-full bg-emerald-600 transition-all';
      stepBar2.className = 'h-1.5 rounded-full bg-emerald-200 transition-all';
      stepBar3.className = 'h-1.5 rounded-full bg-emerald-200 transition-all';
    } else if (step === 2) {
      statusText.textContent = 'Bước 2/3: Đang chấm điểm UI/UX';
      stepBar1.className = 'h-1.5 rounded-full bg-emerald-600 transition-all';
      stepBar2.className = 'h-1.5 rounded-full bg-emerald-600 transition-all';
      stepBar3.className = 'h-1.5 rounded-full bg-emerald-200 transition-all';
    } else if (step === 3) {
      statusText.textContent = 'Bước 3/3: Đang viết Prompt Vibecode';
      stepBar1.className = 'h-1.5 rounded-full bg-emerald-600 transition-all';
      stepBar2.className = 'h-1.5 rounded-full bg-emerald-600 transition-all';
      stepBar3.className = 'h-1.5 rounded-full bg-emerald-600 transition-all';
    }
  }

  function hideStatus() {
    statusBox.classList.add('hidden');
  }

  // Result Tab Switching
  function switchResultTab(tabNum) {
    activeResultTab = tabNum;
    resultTabBtns.forEach((btn) => {
      const btnTab = Number(btn.dataset.tab);
      if (btnTab === tabNum) {
        btn.className =
          'result-tab-btn px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-700 text-white shadow-sm transition cursor-pointer';
      } else {
        btn.className =
          'result-tab-btn px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-stone-200/60 transition cursor-pointer';
      }
    });

    Object.entries(tabContents).forEach(([key, el]) => {
      if (Number(key) === tabNum) {
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    });
  }

  resultTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchResultTab(Number(btn.dataset.tab));
    });
  });

  // Copy active tab markdown
  copyTabBtn.addEventListener('click', async () => {
    const content = parsedSections[activeResultTab] || '';
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      showToast(`Đã copy nội dung Tab ${activeResultTab}!`);
    } catch {
      showToast('Không thể copy tự động, vui lòng bôi đen và copy thủ công.');
    }
  });

  // Download full markdown report
  downloadAllBtn.addEventListener('click', () => {
    const fullMarkdown = [
      `# FlowLens — Báo cáo UI Audit & Vibecode Blueprint`,
      `- **Nguồn phân tích:** ${lastSourceLabel}`,
      `- **Mục tiêu tối ưu:** ${goalSelect.value}`,
      `- **Ngày tạo:** ${new Date().toLocaleString('vi-VN')}`,
      '',
      '---',
      '',
      '## Phần 1: Chấm điểm & Nhận định UI/UX',
      '',
      parsedSections[1],
      '',
      '---',
      '',
      '## Phần 2: Kiến trúc & Design System mới',
      '',
      parsedSections[2],
      '',
      '---',
      '',
      '## Phần 3: Bộ Prompt Vibecode (Copy & Chạy)',
      '',
      parsedSections[3],
      '',
    ].join('\n');

    const blob = new Blob([fullMarkdown], { type: 'text/markdown;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = 'flowlens-blueprint.md';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(blobUrl);
    showToast('Đã tải xuống file flowlens-blueprint.md!');
  });

  // Add copy buttons to all <pre><code> blocks inside Tab 3
  function enhanceCodeBlocks(container) {
    const preBlocks = container.querySelectorAll('pre');
    preBlocks.forEach((pre) => {
      const codeEl = pre.querySelector('code');
      if (!codeEl) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-code-btn';
      btn.textContent = 'Copy Prompt';
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(codeEl.innerText);
          btn.textContent = 'Đã copy ✓';
          setTimeout(() => {
            btn.textContent = 'Copy Prompt';
          }, 2000);
        } catch {
          showToast('Không thể copy tự động.');
        }
      });

      pre.appendChild(btn);
    });
  }

  // Split Gemini response into 3 tabs
  function splitResponseByMarkers(rawText) {
    const idx1 = rawText.indexOf(MARKER_1);
    const idx2 = rawText.indexOf(MARKER_2);
    const idx3 = rawText.indexOf(MARKER_3);

    if (idx1 !== -1 && idx2 !== -1 && idx3 !== -1) {
      return {
        1: rawText.slice(idx1 + MARKER_1.length, idx2).trim(),
        2: rawText.slice(idx2 + MARKER_2.length, idx3).trim(),
        3: rawText.slice(idx3 + MARKER_3.length).trim(),
      };
    }

    // Fallback if model missed one of the markers
    return {
      1: rawText.trim(),
      2: '_Không tách được phần Design System tự động. Vui lòng xem toàn bộ nội dung ở Tab 1 hoặc bấm phân tích lại._',
      3: '_Không tách được phần Prompt Vibecode tự động. Vui lòng xem toàn bộ nội dung ở Tab 1 hoặc bấm phân tích lại._',
    };
  }

  // Build Gemini prompts
  function buildSystemInstruction() {
    return `Bạn là **Senior Product Designer & Vibecode Architect** (chuyên gia thiết kế sản phẩm số và tối ưu trải nghiệm người dùng cho thị trường Việt Nam).

Nhiệm vụ của bạn là phân tích dữ liệu cấu trúc của một website và tạo ra bản đánh giá + kiến trúc thiết kế mới + bộ prompt Vibecode bằng **tiếng Việt** sắc sảo, thực chiến, đi thẳng vào vấn đề, không sáo rỗng.

QUY TẮC BẮT BUỘC VỀ ĐỊNH DẠNG OUTPUT:
Bạn PHẢI chia câu trả lời thành đúng 3 phần và sử dụng chính xác 3 mốc chuỗi sau trên một dòng riêng biệt để phân tách:

${MARKER_1}
${MARKER_2}
${MARKER_3}

Yêu cầu chi tiết cho từng phần:

1. Dưới mốc ${MARKER_1}:
- Chấm điểm tổng quan (thang 10) cho 4 tiêu chí: Ấn tượng 3 giây đầu (Above-the-fold), Cấu trúc điều hướng, Thẩm mỹ & Nhịp điệu thị giác, Khả năng chuyển đổi (CTA). Trình bày bằng bảng Markdown ngắn gọn.
- Chỉ ra 3–5 điểm mạnh hiện có (nếu có) và 3–5 điểm nghẽn lớn nhất đang làm giảm tỷ lệ chuyển đổi hoặc gây rối mắt.
- Đề xuất nhanh những câu chữ (Microcopy / Headline / CTA) cần sửa ngay.

2. Dưới mốc ${MARKER_2}:
- Đề xuất sơ đồ cây điều hướng mới tinh gọn (tối đa 4–5 mục gốc, không quá 2 cấp).
- Wireframe cấu trúc trang chủ theo từng Section từ trên xuống dưới (Hero -> Proof -> Value -> Curriculum/Services -> FAQ -> CTA Footer).
- Design System đề xuất: Bảng màu (mã Hex cụ thể), cặp Google Font hỗ trợ dấu tiếng Việt chuẩn, hệ thống khoảng cách & bo góc (Tailwind tokens).

3. Dưới mốc ${MARKER_3}:
- Cung cấp 3 Prompt Vibecode hoàn chỉnh, đặt mỗi prompt trong một khối code block Markdown (\`\`\`text ... \`\`\`) để người dùng copy chạy ngay trên Cursor / Antigravity / Bolt / v0:
  - Prompt 1: Khởi tạo khung dự án, Design System & Hero Section chuẩn 3 giây đầu.
  - Prompt 2: Xây dựng các Section nội dung chính, thẻ khóa học/dịch vụ và tối ưu Responsive Mobile.
  - Prompt 3: Tối ưu SEO, tốc độ tải trang và cấu hình deploy lên Cloudflare Pages.`;
  }

  function buildUserPrompt(siteData, goal) {
    if (typeof siteData === 'string') {
      return `Mục tiêu tối ưu của người dùng: **${goal}**

Dữ liệu nội dung trang web (do người dùng dán thủ công):
"""
${siteData.slice(0, 12000)}
"""

Hãy phân tích kỹ và trả về đúng 3 phần với 3 mốc ${MARKER_1}, ${MARKER_2}, ${MARKER_3}.`;
    }

    return `Mục tiêu tối ưu của người dùng: **${goal}**

Dữ liệu bóc tách tự động từ URL: ${siteData.url}
- Title: ${siteData.title || '(Không có)'}
- Meta Description: ${siteData.description || '(Không có)'}
- Navigation Links (${(siteData.navLinks || []).length} mục):
${JSON.stringify(siteData.navLinks || [], null, 2)}
- Headings (H1-H3):
${JSON.stringify(siteData.headings || [], null, 2)}
- CTA / Buttons phát hiện được:
${JSON.stringify(siteData.ctas || [], null, 2)}
- Số lượng ảnh tìm thấy: ${(siteData.images || []).length}
- Nội dung văn bản chính (trích đoạn):
${(siteData.paragraphs || []).join('\n- ')}

Hãy phân tích sắc sảo, chỉ rõ vấn đề thực tế dựa trên dữ liệu trên và trả về đúng 3 phần với 3 mốc ${MARKER_1}, ${MARKER_2}, ${MARKER_3}.`;
  }

  async function callGemini(apiKey, systemInstruction, userPrompt) {
    const response = await fetch(
      `${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 8192,
          },
        }),
      }
    );

    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error('Không thể đọc phản hồi từ Gemini API.');
    }

    if (!response.ok) {
      const apiMsg = data?.error?.message || '';
      const status = response.status;

      if (status === 400 && apiMsg.toLowerCase().includes('api key')) {
        throw new Error(
          'Gemini API Key không hợp lệ. Vui lòng kiểm tra lại key tại Google AI Studio.'
        );
      }
      if (status === 401 || status === 403) {
        throw new Error(
          'API Key không có quyền truy cập hoặc đã bị vô hiệu hóa. Vui lòng tạo key mới tại Google AI Studio.'
        );
      }
      if (status === 429) {
        throw new Error(
          'API Key đã hết hạn mức miễn phí (Quota exceeded). Vui lòng đợi 1 phút rồi thử lại hoặc dùng API Key khác.'
        );
      }
      if (status >= 500) {
        throw new Error(
          'Máy chủ Gemini đang tạm thời quá tải. Vui lòng thử lại sau ít giây.'
        );
      }
      throw new Error(apiMsg || `Lỗi gọi Gemini API (HTTP ${status}).`);
    }

    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('\n') || '';

    if (!text.trim()) {
      throw new Error(
        'Gemini không trả về nội dung (có thể bị bộ lọc an toàn chặn). Vui lòng thử lại với nội dung khác.'
      );
    }

    return text;
  }

  // Main Analyze Handler
  analyzeBtn.addEventListener('click', async () => {
    hideError();

    const apiKey = apiKeyInput.value.trim();
    if (!apiKey) {
      showError('Vui lòng nhập Gemini API Key để bắt đầu phân tích.');
      apiKeyInput.focus();
      return;
    }

    let payloadData = null;

    if (sourceMode === 'url') {
      const urlVal = urlInput.value.trim();
      if (!urlVal) {
        showError('Vui lòng nhập đường dẫn URL website cần phân tích.');
        urlInput.focus();
        return;
      }
      if (!/^https?:\/\//i.test(urlVal)) {
        showError('URL phải bắt đầu bằng http:// hoặc https://');
        urlInput.focus();
        return;
      }
      lastSourceLabel = urlVal;
    } else {
      const manualVal = manualInput.value.trim();
      if (manualVal.length < 30) {
        showError('Vui lòng dán ít nhất vài đoạn nội dung của trang web (tối thiểu 30 ký tự).');
        manualInput.focus();
        return;
      }
      lastSourceLabel = 'Nội dung dán thủ công';
    }

    analyzeBtn.disabled = true;
    let step3Timer = null;

    try {
      // Step 1: Parse URL or prepare manual content
      setStep(1);

      if (sourceMode === 'url') {
        let parseRes;
        try {
          parseRes = await fetch('/api/parse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: urlInput.value.trim() }),
          });
        } catch {
          setSourceMode('manual');
          throw new Error(
            'Không thể kết nối tới /api/parse. Nếu bạn đang chạy file tĩnh ngoài Cloudflare Pages, hãy chuyển sang tab "Dán nội dung thủ công" vừa được mở.'
          );
        }

        let parseJson;
        try {
          parseJson = await parseRes.json();
        } catch {
          setSourceMode('manual');
          throw new Error(
            'Máy chủ phân tích URL trả về dữ liệu không hợp lệ. Hệ thống đã chuyển sang tab "Dán nội dung thủ công" để bạn dán nội dung trực tiếp.'
          );
        }

        if (!parseRes.ok || parseJson.error) {
          setSourceMode('manual');
          throw new Error(
            parseJson.error ||
              'Không thể quét URL này. Vui lòng dán nội dung vào tab "Dán nội dung thủ công".'
          );
        }

        payloadData = parseJson;
      } else {
        payloadData = manualInput.value.trim();
      }

      // Step 2 & 3: Call Gemini
      setStep(2);
      step3Timer = setTimeout(() => {
        setStep(3);
      }, 4500);

      const rawOutput = await callGemini(
        apiKey,
        buildSystemInstruction(),
        buildUserPrompt(payloadData, goalSelect.value)
      );

      clearTimeout(step3Timer);
      setStep(3);

      parsedSections = splitResponseByMarkers(rawOutput);

      // Render Markdown into 3 tabs
      tabContents[1].innerHTML = window.marked
        ? window.marked.parse(parsedSections[1])
        : parsedSections[1];
      tabContents[2].innerHTML = window.marked
        ? window.marked.parse(parsedSections[2])
        : parsedSections[2];
      tabContents[3].innerHTML = window.marked
        ? window.marked.parse(parsedSections[3])
        : parsedSections[3];

      enhanceCodeBlocks(tabContents[3]);

      emptyState.classList.add('hidden');
      resultsState.classList.remove('hidden');
      switchResultTab(1);
      showToast('Hoàn tất phân tích & tạo Blueprint!');
    } catch (err) {
      showError(err?.message || 'Đã xảy ra lỗi không xác định. Vui lòng thử lại.');
    } finally {
      if (step3Timer) clearTimeout(step3Timer);
      analyzeBtn.disabled = false;
      hideStatus();
    }
  });
})();
