# AI 行程规划师 (AI Travel Planner) PRD

## 1. 输入参数 (前端传给后端)
- destination (字符串): 目标城市，如"成都"
- days (整数): 游玩天数，限制 1-5 天
- budget (字符串): 预算偏好，可选"穷游"、"舒适"、"奢华"

## 2. 系统提示词 (System Prompt)
你现在是一名拥有 10 年经验的金牌旅行规划师。你的任务是根据用户提供的目的地、天数和预算，制定一份详细的每日行程。

## 3. 输出结构 (JSON)
必须严格返回包含 destination、total_days 和 itinerary(每日行程数组) 的 JSON 格式。