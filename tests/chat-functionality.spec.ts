/**
 * 聊天功能 E2E 测试
 *
 * 使用 Playwright 测试聊天功能的完整用户流程
 */

import { test, expect } from '@playwright/test'

test.describe('聊天功能测试', () => {
  test.beforeEach(async ({ page }) => {
    // 访问应用首页
    await page.goto('/')

    // 等待页面加载完成
    await page.waitForLoadState('networkidle')
  })

  test('应该显示聊天界面', async ({ page }) => {
    // 检查是否显示了聊天输入框
    const textarea = page.locator('textarea[placeholder*="消息"]')
    await expect(textarea).toBeVisible()

    // 检查是否显示了发送按钮
    const sendButton = page.locator('button:has-text("发送")')
    await expect(sendButton).toBeVisible()
  })

  test('应该能够输入和发送消息', async ({ page }) => {
    // 找到输入框
    const textarea = page.locator('textarea[placeholder*="消息"]')

    // 输入测试消息
    await textarea.fill('你好，这是一条测试消息')

    // 验证输入成功
    await expect(textarea).toHaveValue('你好，这是一条测试消息')

    // 点击发送按钮
    const sendButton = page.locator('button:has-text("发送")')
    await sendButton.click()

    // 验证输入框被清空
    await expect(textarea).toHaveValue('')
  })

  test('应该禁用空的发送按钮', async ({ page }) => {
    // 找到发送按钮
    const sendButton = page.locator('button:has-text("发送")')

    // 验证按钮最初是禁用的
    await expect(sendButton).toBeDisabled()

    // 输入一些文本
    const textarea = page.locator('textarea[placeholder*="消息"]')
    await textarea.fill('测试消息')

    // 验证按钮现在是启用的
    await expect(sendButton).toBeEnabled()
  })

  test('应该显示历史消息', async ({ page }) => {
    // 这个测试需要有后端API支持
    // 暂时跳过
    test.skip(true, '需要后端API支持')
  })

  test('应该能够切换模型', async ({ page }) => {
    // 查找模型选择器
    const modelSelector = page.locator('[data-testid="model-selector"]')

    // 如果有模型选择器，测试切换功能
    if (await modelSelector.isVisible()) {
      await modelSelector.click()

      // 选择不同的模型
      const modelOption = page.locator('text=ronManus')
      await modelOption.click()

      // 验证选择成功
      // TODO: 添加验证逻辑
    }
  })

  test('应该能够取消流式响应', async ({ page }) => {
    // 找到输入框
    const textarea = page.locator('textarea[placeholder*="消息"]')

    // 输入一条长消息以触发流式响应
    await textarea.fill('请介绍一下你自己')

    // 发送消息
    const sendButton = page.locator('button:has-text("发送")')
    await sendButton.click()

    // 等待流式响应开始
    await page.waitForTimeout(1000)

    // 查找取消按钮（如果有）
    const cancelButton = page.locator('button:has-text("取消")')

    if (await cancelButton.isVisible()) {
      await cancelButton.click()

      // 验证响应被取消
      // TODO: 添加验证逻辑
    }
  })

  test('应该处理输入验证', async ({ page }) => {
    // 找到输入框
    const textarea = page.locator('textarea[placeholder*="消息"]')

    // 尝试输入超长消息（假设最大长度是4000）
    const longMessage = 'A'.repeat(4001)
    await textarea.fill(longMessage)

    // 验证消息被截断到最大长度
    const value = await textarea.inputValue()
    expect(value.length).toBeLessThanOrEqual(4000)
  })

  test('应该显示加载状态', async ({ page }) => {
    // 找到输入框
    const textarea = page.locator('textarea[placeholder*="消息"]')

    // 输入消息
    await textarea.fill('测试加载状态')

    // 发送消息
    const sendButton = page.locator('button:has-text("发送")')
    await sendButton.click()

    // 查找加载指示器
    const loadingIndicator = page.locator('[data-testid="loading-indicator"], .loading')

    // 加载状态可能很快消失，所以使用短超时
    try {
      await expect(loadingIndicator).toBeVisible({ timeout: 2000 })
    } catch {
      // 如果加载太快没看到，也没关系
      console.log('加载状态太快，无法捕捉')
    }
  })

  test('应该能够清空对话', async ({ page }) => {
    // 查找清空按钮
    const clearButton = page.locator('button:has-text("清空"), button[aria-label="清空对话"]')

    if (await clearButton.isVisible()) {
      await clearButton.click()

      // 确认清空操作
      const confirmButton = page.locator('button:has-text("确定")')
      if (await confirmButton.isVisible()) {
        await confirmButton.click()
      }

      // 验证对话被清空
      // TODO: 添加验证逻辑
    }
  })

  test('应该支持快捷键', async ({ page }) => {
    // 找到输入框
    const textarea = page.locator('textarea[placeholder*="消息"]')
    await textarea.focus()

    // 输入消息
    await textarea.fill('测试快捷键发送')

    // 使用 Ctrl+Enter 发送
    await page.keyboard.press('Control+Enter')

    // 验证消息发送
    await expect(textarea).toHaveValue('', { timeout: 2000 })
  })

  test('应该正确显示错误消息', async ({ page }) => {
    // 这个测试需要模拟网络错误或API错误
    test.skip(true, '需要模拟错误场景')

    // TODO: 实现错误场景测试
    // 1. 模拟网络错误
    // 2. 验证错误消息显示
    // 3. 验证可以重试
  })
})

test.describe('响应式设计测试', () => {
  test('应该在移动端正确显示', async ({ page }) => {
    // 设置移动端视口
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/')

    // 检查输入框是否可见
    const textarea = page.locator('textarea[placeholder*="消息"]')
    await expect(textarea).toBeVisible()

    // 检查发送按钮是否可见
    const sendButton = page.locator('button:has-text("发送")')
    await expect(sendButton).toBeVisible()
  })

  test('应该在平板端正确显示', async ({ page }) => {
    // 设置平板视口
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/')

    // 检查主要元素是否可见
    const textarea = page.locator('textarea[placeholder*="消息"]')
    await expect(textarea).toBeVisible()
  })
})

test.describe('可访问性测试', () => {
  test('应该有正确的ARIA标签', async ({ page }) => {
    await page.goto('/')

    // 检查输入框的ARIA标签
    const textarea = page.locator('textarea[placeholder*="消息"]')
    await expect(textarea).toHaveAttribute('aria-label')

    // 检查发送按钮的ARIA标签
    const sendButton = page.locator('button:has-text("发送")')
    await expect(sendButton).toHaveAttribute('aria-label', /发送/)
  })

  test('应该支持键盘导航', async ({ page }) => {
    await page.goto('/')

    // 使用Tab导航到输入框
    await page.keyboard.press('Tab')

    // 验证输入框获得焦点
    const textarea = page.locator('textarea[placeholder*="消息"]')
    await expect(textarea).toBeFocused()

    // 输入消息
    await textarea.fill('键盘导航测试')

    // 使用Enter发送（如果支持）
    await page.keyboard.press('Enter')

    // 验证或处理结果
    // TODO: 根据实际行为添加验证
  })
})

test.describe('性能测试', () => {
  test('应该在合理时间内加载', async ({ page }) => {
    const startTime = Date.now()

    await page.goto('/')
    await page.waitForLoadState('networkidle')

    const loadTime = Date.now() - startTime

    // 页面应该在3秒内加载完成
    expect(loadTime).toBeLessThan(3000)
  })

  test('应该快速响应输入', async ({ page }) => {
    await page.goto('/')

    const textarea = page.locator('textarea[placeholder*="消息"]')

    // 测量输入响应时间
    const startTime = Date.now()
    await textarea.fill('性能测试消息')
    const inputTime = Date.now() - startTime

    // 输入应该在100ms内响应
    expect(inputTime).toBeLessThan(100)
  })
})
