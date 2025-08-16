/**
 * HTTPS 动画控制器 (v2 - Refactored)
 * - 职责：绑定UI事件，调用动画核心方法。
 * - 通过构造函数接收动画实例（依赖注入）。
 */
class AnimationController {
  constructor(animationInstance) {
    this.animation = animationInstance;
    if (!this.animation) {
      console.error("错误：动画实例未提供给控制器。");
      return;
    }
    this._initDOMElements();
    this._bindControls();
    this._hookAnimationCallbacks();
    this.updateButtons(); // 设置初始按钮状态
  }

  _initDOMElements() {
    const DOMElements = {
      btnPrev: "#prev-btn",
      btnNext: "#next-btn",
      btnPlay: "#play-btn",
      btnPause: "#pause-btn",
    };

    let allFound = true;
    for (const [key, selector] of Object.entries(DOMElements)) {
      this[key] = document.querySelector(selector);
      if (!this[key]) {
        console.error(`[Controller] 关键页面元素未找到: ${selector}`);
        allFound = false;
      }
    }
    if (!allFound) throw new Error("控制器初始化失败：一个或多个必需的按钮或滑块未找到。");
  }

  _bindControls() {
    this.btnPrev.addEventListener("click", () => {
      if (this.btnPrev.disabled) return;
      this.animation.pause();
      this.animation.prevStep();
    });

    this.btnNext.addEventListener("click", () => {
      if (this.btnNext.disabled) return;
      this.animation.pause();
      this.animation.nextStep();
    });

    this.btnPlay.addEventListener("click", () => this.animation.play());
    this.btnPause.addEventListener("click", () => this.animation.pause());


    document.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") this.btnPrev.click();
      else if (e.key === "ArrowRight") this.btnNext.click();
      else if (e.key === " ") {
        if (this.animation.isPlaying) this.btnPause.click();
        else this.btnPlay.click();
        e.preventDefault();
      }
    });
  }

  _hookAnimationCallbacks() {
    this.animation.onStepChange = () => this.updateButtons();
    this.animation.onPlayStateChange = () => this.updatePlayPauseVisual();
  }

  updateButtons() {
    const atFirst = this.animation.currentStep === 1;
    const atLast = this.animation.currentStep === this.animation.totalSteps;
    this._setDisabled(this.btnPrev, atFirst);
    this._setDisabled(this.btnNext, atLast);
    this.updatePlayPauseVisual();
  }

  updatePlayPauseVisual() {
    const isPlaying = this.animation.isPlaying;
    this.btnPlay.style.display = isPlaying ? "none" : "inline-block";
    this.btnPause.style.display = isPlaying ? "inline-block" : "none";
  }

  _setDisabled(btn, disabled) {
    if (!btn) return;
    btn.disabled = !!disabled;
    btn.classList.toggle("disabled", !!disabled);
  }
}