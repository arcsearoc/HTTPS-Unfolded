
/**
 * HTTPS 协议动画核心类 (v2 - Refactored)
 * - 职责：管理动画状态、步骤数据和播放逻辑。
 * - 不直接操作DOM事件，由控制器注入回调。
 */
class HttpsAnimation {
  constructor() {
    this.currentStep = 1;
    this.totalSteps = 8; // 更新总步骤为8
    this.isPlaying = false;
    this.speed = 0.5; // 固定速度
    this._timeouts = [];
    this.onStepChange = null;
    this.onPlayStateChange = null;

    this.steps = [
      {
        phase: "阶段一: TCP 连接建立",
        title: "步骤 1: TCP 握手 (1/3): SYN",
        desc: `一切通信始于一个可靠的连接。
- 状态：客户端准备发起连接。
- 动作：客户端向服务器发送一个 SYN (同步) 包，请求建立连接。
- 技术状态：客户端进入 SYN_SENT 状态。`
      },
      {
        phase: "阶段一: TCP 连接建立",
        title: "步骤 2: TCP 握手 (2/3): SYN-ACK",
        desc: `服务器听到了客户端的请求，并做出了回应。
- 状态：服务器已收到 SYN，准备确认并同步。
- 动作：服务器发回一个 SYN-ACK 包，既确认了客户端的请求，也发出了自己的同步请求。
- 技术状态：服务器进入 SYN_RECEIVED 状态。`
      },
      {
        phase: "阶段一: TCP 连接建立",
        title: "步骤 3: TCP 握手 (3/3): ACK",
        desc: `客户端收到了服务器的回应，完成最后的确认。
- 状态：客户端已收到 SYN-ACK，准备完成握手。
- 动作：客户端发送一个 ACK (确认) 包。
- 结果：TCP 连接成功建立，双方进入 ESTABLISHED 状态。`
      },
      {
        phase: "阶段二: SSL/TLS 安全握手",
        title: "步骤 4: TLS 握手 (1/4): Client Hello",
        desc: `TCP 连接已就绪，客户端现在发起安全握手。
- 状态：客户端准备发送加密参数。
- 动作：发送 ClientHello 消息，内含支持的 TLS 版本、加密套件列表、以及一个客户端随机数 (Client Random)。
- 目标：告知服务器自己的加密能力。`
      },
      {
        phase: "阶段二: SSL/TLS 安全握手",
        title: "步骤 5: TLS 握手 (2/4): Server Hello & Certificate",
        desc: `服务器收到了客户端的能力列表，现在需要做出选择并证明自己。
- 状态：服务器已选定加密套件和 TLS 版本。
- 动作：发送 ServerHello（包含所选参数和一个服务器随机数 Server Random）及自身的数字证书。
- 目标：让客户端确认连接参数并准备验证服务器身份。`
      },
      {
        phase: "阶段二: SSL/TLS 安全握手",
        title: "步骤 6: TLS 握手 (3/4): 客户端验证与密钥交换",
        desc: `客户端必须验证收到的证书是否可信，然后才能交换密钥。
- 状态：客户端正在对照内置的 CA 列表验证证书签名。
- 动作：验证成功后，生成一个新的随机数（预主密钥），用服务器的公钥加密后发送。
- 目标：安全地将生成会话密钥所需的最后一份材料交给服务器。`
      },
      {
        phase: "阶段二: SSL/TLS 安全握手",
        title: "步骤 7: TLS 握手 (4/4): 服务器加密切换",
        desc: `服务器用自己的私钥解密，获取了预主密钥。现在双方材料齐全。
- 状态：客户端和服务器各自使用三个随机数生成了完全相同的会话密钥。
- 动作：服务器发送“切换加密”通知，并发送一条用新会话密钥加密的“Finished”消息作为验证。
- 结果：安全握手完成，加密通道建立。`
      },
      {
        phase: "阶段三: 加密数据传输",
        title: "步骤 8: 加密的 HTTP 通信",
        desc: `安全通道已建立，双方使用对称的会话密钥进行加密通信。
- 状态：客户端和服务器共享相同的会话密钥。
- 动作：所有应用层数据（如 HTTP 请求和响应）在发送前都会被会话密钥加密，接收后解密。
- 结果：实现了端到端的加密通信，确保了数据的机密性和完整性。`
      }
    ];

    this._initDomElements();
  }

  _initDomElements() {
    const DOMElements = {
      elPhaseTitle: "#phase-title", // 新增阶段标题元素
      elTitle: "#step-title",
      elDesc: "#step-description",
      elCur: "#current-step",
      elTotal: "#total-steps",
      elPacket: ".data-packet",
      elClient: ".device.client",
      elServer: ".device.server",
      elCA: ".device.ca-authority"
    };

    let allFound = true;
    for (const [key, selector] of Object.entries(DOMElements)) {
      this[key] = document.querySelector(selector);
      if (!this[key]) {
        console.error(`[Animation] 关键页面元素未找到: ${selector}`);
        allFound = false;
      }
    }
    if (!allFound) throw new Error("动画核心初始化失败：一个或多个必需的页面元素未找到。");
  }

  // 由 main.js 在控制器准备好后调用
  init() {
    this.updateUI();
  }

  updateUI() {
    const step = this.steps[this.currentStep - 1];
    if (!step) return;

    // 更新阶段标题
    if (this.elPhaseTitle) this.elPhaseTitle.textContent = step.phase;
    if (this.elTitle) this.elTitle.textContent = step.title;
    if (this.elDesc) this.elDesc.textContent = step.desc;
    if (this.elCur) this.elCur.textContent = String(this.currentStep);
    if (this.elTotal) this.elTotal.textContent = String(this.totalSteps);

    this._playStepAnimation(this.currentStep);

    if (typeof this.onStepChange === "function") {
      this.onStepChange();
    }
  }

  nextStep() {
    if (this.currentStep < this.totalSteps) {
      this.currentStep++;
      this.updateUI();
      return true;
    }
    return false;
  }

  prevStep() {
    if (this.currentStep > 1) {
      this.currentStep--;
      this.updateUI();
      return true;
    }
    return false;
  }

  play() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    if (typeof this.onPlayStateChange === "function") this.onPlayStateChange();
    this._playLoop();
  }

  pause() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this._resetAnimation();
    if (typeof this.onPlayStateChange === "function") this.onPlayStateChange();
  }

  _playLoop() {
    if (!this.isPlaying) return;
    const duration = this._getStepDuration(this.currentStep);
    const timeoutId = setTimeout(() => {
      if (this.nextStep()) {
        if (this.isPlaying) this._playLoop();
      } else {
        this.isPlaying = false;
        if (typeof this.onPlayStateChange === "function") this.onPlayStateChange();
      }
    }, duration);
    this._timeouts.push(timeoutId);
  }

  _playStepAnimation(step) {
    this._resetAnimation();
    switch (step) {
      case 1: this._animateClientToServer(); break; // TCP: SYN
      case 2: this._animateServerToClient(); break; // TCP: SYN-ACK
      case 3: this._animateClientToServer(); break; // TCP: ACK
      case 4: this._animateClientToServer(); break; // TLS: Client Hello
      case 5: this._animateServerToClient(true); break; // TLS: Server Hello with CA
      case 6: this._animateCertificateVerificationAndKeyExchange(); break; // TLS: Client Verify & Key Exchange
      case 7: this._animateServerToClient(); break; // TLS: Server Finished
      case 8: this._animateEncryptedCommunication(); break; // Encrypted Data
    }
  }

  _resetAnimation() {
    this._timeouts.forEach(clearTimeout);
    this._timeouts = [];
    // Packet visibility and position is now handled by individual animation methods
    // to allow state to persist between steps.
    [this.elClient, this.elServer, this.elCA].forEach(el => {
      if (el) el.classList.remove("highlight");
    });
  }


  _animateCertificateVerificationAndKeyExchange() {
    const verificationDuration = 1500 / this.speed;
    const travelDuration = 1500 / this.speed;

    // Part 1: Verification animation (Client and CA highlight)
    if (this.elClient) this.elClient.classList.add("highlight");
    if (this.elCA) this.elCA.classList.add("highlight");
    if (this.elServer) this.elServer.classList.remove("highlight");
    if (this.elPacket) this.elPacket.style.display = 'none'; // Hide packet during verification

    // Part 2: After verification, send the key exchange packet
    this._after(verificationDuration, () => {
      if (this.elCA) this.elCA.classList.remove("highlight"); // CA highlight is temporary
      
      if (!this.elPacket) return;
      this.elPacket.style.display = "block";
      this.elPacket.style.animation = `moveRight ${travelDuration}ms ease-in-out forwards`;
    });

    // Part 3: At the end of travel
    this._after(verificationDuration + travelDuration, () => {
        if (this.elClient) this.elClient.classList.remove("highlight");
        if (this.elServer) this.elServer.classList.add("highlight");
    });
  }

  _animateClientToServer() {
    if (!this.elPacket) return;
    const duration = 1500 / this.speed;

    // 核心修复：强制重置动画，让数据包回到CSS定义的初始位置（客户端侧）
    this.elPacket.style.animation = 'none';
    void this.elPacket.offsetWidth; // 触发浏览器重绘以应用重置

    this.elPacket.style.display = "block";
    this.elPacket.style.animation = `moveRight ${duration}ms ease-in-out forwards`;
    
    // 设置当前步骤的正确高亮状态
    if (this.elClient) this.elClient.classList.add("highlight");
    if (this.elServer) this.elServer.classList.remove("highlight");

    // 动画结束后，更新高亮状态
    this._after(duration, () => {
      if (this.elClient) this.elClient.classList.remove("highlight");
      if (this.elServer) this.elServer.classList.add("highlight");
    });
  }

  _animateServerToClient(withCA = false) {
    const d = 1500 / this.speed;
    if (!this.elPacket) return;

    this.elPacket.style.display = "block";
    this.elPacket.style.animation = `moveLeft ${d}ms ease-in-out forwards`;

    if (this.elServer) this.elServer.classList.add("highlight");
    if (this.elClient) this.elClient.classList.remove("highlight");
    if (withCA && this.elCA) {
        this._after(d / 2, () => this.elCA.classList.add("highlight"));
    }

    this._after(d, () => {
        if (this.elServer) this.elServer.classList.remove("highlight");
        if (this.elClient) this.elClient.classList.add("highlight");
        // CA highlight is temporary for the step, so remove it when the step ends.
        if (withCA && this.elCA) this.elCA.classList.remove("highlight");
    });
  }

  _animateCertificateVerification() {
    if (this.elClient) this.elClient.classList.add("highlight");
    if (this.elCA) this.elCA.classList.add("highlight");
  }

  _animateKeyGeneration() {
    if (this.elClient) this.elClient.classList.add("highlight");
    if (this.elServer) this.elServer.classList.add("highlight");
  }

  _animateHandshakeFinished() {
    const d = 900 / this.speed;
    if (!this.elPacket) return;
    this.elPacket.style.display = "block";
    this.elPacket.style.animation = `moveRight ${d}ms ease-in-out`;
    if (this.elClient) this.elClient.classList.add("highlight");
    this._after(d, () => {
      this.elPacket.style.animation = `moveLeft ${d}ms ease-in-out`;
      if (this.elServer) this.elServer.classList.add("highlight");
    });
  }

  _animateEncryptedCommunication() {
    const d = 1300 / this.speed;
    if (!this.elPacket) return;

    // Part 1: Client sends request
    this.elPacket.style.display = "block";
    this.elPacket.style.animation = `moveRight ${d}ms ease-in-out forwards`;
    if (this.elClient) this.elClient.classList.add("highlight");
    if (this.elServer) this.elServer.classList.remove("highlight");

    // Part 2: Server receives and sends response
    this._after(d, () => {
      if (this.elClient) this.elClient.classList.remove("highlight");
      if (this.elServer) this.elServer.classList.add("highlight");
      
      this.elPacket.style.animation = `moveLeft ${d}ms ease-in-out forwards`;
    });

    // Part 3: Client receives response
    this._after(d * 2, () => {
        if (this.elServer) this.elServer.classList.remove("highlight");
        if (this.elClient) this.elClient.classList.add("highlight");
    });
  }

  _getStepDuration(step) {
    const by = (ms) => Math.round(ms / this.speed + 250);
    switch (step) {
      case 1: return by(1500); // TCP: SYN
      case 2: return by(1500); // TCP: SYN-ACK
      case 3: return by(1500); // TCP: ACK
      case 4: return by(1500); // TLS: Client Hello
      case 5: return by(1800); // TLS: Server Hello
      case 6: return by(3000); // TLS: Client Verify (1.5s) + Key Exchange (1.5s)
      case 7: return by(1800); // TLS: Server Finished
      case 8: return by(2600); // Encrypted Data
      default: return by(1500);
    }
  }

  _after(delay, fn) {
    const id = setTimeout(fn, delay);
    this._timeouts.push(id);
  }
}