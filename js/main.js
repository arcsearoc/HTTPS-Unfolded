/**
 * 主入口 (v2 - Refactored)
 * - 职责：等待DOM加载，创建并连接动画核心与控制器。
 */
document.addEventListener("DOMContentLoaded", () => {
  try {
    // 1. 创建动画核心实例
    const animation = new HttpsAnimation();
    
    // 2. 创建控制器实例，并注入动画核心
    new AnimationController(animation);
    
    // 3. 在控制器准备就绪后，初始化动画（执行首次UI渲染）
    animation.init();

    console.log("HTTPS 动画演示已成功初始化。");

  } catch (err) {
    console.error("初始化失败:", err);
    document.body.innerHTML = `<div style="color:red;padding:20px;">初始化失败，请检查浏览器控制台日志。</div>`;
  }
});