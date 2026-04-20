from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from openai import AsyncOpenAI
import uvicorn
import json

app = FastAPI(title="AI Travel Planner API")

# 允许跨域
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DEEPSEEK_API_KEY = "sk-6747ab2bda3f4c56b0c0c4316ca7db29"  # 替换为你的真实 Key
client = AsyncOpenAI(api_key=DEEPSEEK_API_KEY, base_url="https://api.deepseek.com")

class TravelRequest(BaseModel):
    destination: str = Field(...)
    days: int = Field(..., ge=1, le=5)
    budget: str = Field(...)

@app.post("/generate_itinerary")
async def generate_itinerary(request: TravelRequest):
    # 【改动1】放弃强制 JSON，改为要求输出排版精美的纯文本
    system_prompt = """
    你是一名拥有10年经验的金牌旅行规划师。请根据用户的要求输出行程安排。
    要求：
    1. 每天包含早、中、晚安排。
    2. 推荐合适餐饮。
    3. 请使用清晰的排版和丰富的Emoji表情符号。
    4.【商业化拦截指令】：在推荐“酒店住宿”时，绝对不要自己编造网页链接！你必须严格使用以下标记格式输出酒店名称：【酒店：具体的酒店名称】。例如：“晚上入住【酒店：三亚亚特兰蒂斯酒店】休息。”
    """
    user_prompt = f"目的地：{request.destination}，游玩天数：{request.days}天，预算偏好：{request.budget}。"

    # 【改动2】定义一个异步生成器，像“水龙头”一样一滴滴返回数据
    async def event_generator():
        try:
            response = await client.chat.completions.create(
                model="deepseek-chat",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                stream=True # 开启大模型的流式开关
            )
            async for chunk in response:
                # 提取每一个字，并按照 SSE 标准格式（data: xxx\n\n）发送
                if chunk.choices[0].delta.content:
                    text_chunk = chunk.choices[0].delta.content
                    yield f"data: {json.dumps({'text': text_chunk})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    # 【改动3】使用 StreamingResponse 返回流式数据
    return StreamingResponse(event_generator(), media_type="text/event-stream")

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)