import { useState } from 'react';
import ReactMarkdown from 'react-markdown'; // 新增这一行
import './App.css';

function App() {
  const [formData, setFormData] = useState({ destination: '', days: 3, budget: '穷游' });
  const [loading, setLoading] = useState(false);
  const [streamText, setStreamText] = useState(''); // 专门用于存储不断拼接的流式文本
  const [error, setError] = useState('');

  const generateItinerary = async (e) => {
    e.preventDefault();
    if (!formData.destination) return setError('请输入目的地');

    setLoading(true);
    setError('');
    setStreamText(''); // 每次点击清空上次的结果

    try {
      const response = await fetch('http://127.0.0.1:8000/generate_itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination: formData.destination,
          days: parseInt(formData.days),
          budget: formData.budget
        })
      });

      if (!response.ok) throw new Error('网络请求失败');

      // 【核心改造】：不使用 response.json()，而是开启一个阅读器不断读取流
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');

      while (true) {
        const { done, value } = await reader.read();
        if (done) break; // 读取结束

        // 将二进制数据解码为文本
        const chunk = decoder.decode(value, { stream: true });
        // 处理 SSE 格式中的换行符
        const lines = chunk.split('\n');

        lines.forEach(line => {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.text) {
                // 像打字机一样，把新获取到的字拼接到之前的文本后面
                setStreamText(prev => prev + data.text);
              }
            } catch (e) {
              console.error('解析数据块出错:', e);
            }
          }
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>🌍 AI 行程规划师</h1>
      <p className="subtitle">拒绝等待，精彩即刻呈现</p>

      <form onSubmit={generateItinerary} className="form-card">
        <div className="form-group">
          <label>目的地：</label>
          <input 
            type="text" 
            placeholder="例如：成都、三亚、东京" 
            value={formData.destination}
            onChange={(e) => setFormData({...formData, destination: e.target.value})}
          />
        </div>
        
        <div className="form-group">
          <label>游玩天数 (1-5天)：</label>
          <input 
            type="number" 
            min="1" max="5" 
            value={formData.days}
            onChange={(e) => setFormData({...formData, days: e.target.value})}
          />
        </div>

        <div className="form-group">
          <label>预算偏好：</label>
          <select 
            value={formData.budget} 
            onChange={(e) => setFormData({...formData, budget: e.target.value})}
          >
            <option value="穷游">背包穷游 (高性价比)</option>
            <option value="舒适">舒适轻奢 (劳逸结合)</option>
            <option value="奢华">豪华尊享 (极致体验)</option>
          </select>
        </div>

        <button type="submit" disabled={loading} className="submit-btn">
          {loading ? 'AI 正在奋笔疾书...' : '✨ 一键生成行程'}
        </button>
      </form>

      {error && <div className="error-box">❌ {error}</div>}

      {/* 【核心改造】：使用 pre 标签完美保留 Markdown 的换行和排版 */}
      {streamText && (
        <div className="result-card" style={{ textAlign: 'left' }}>
          <h2>📍 您的专属行程：</h2>
          <div className="markdown-container" style={{ lineHeight: '1.6' }}>
            <ReactMarkdown>
              {/* 【核心商业化改造】：拦截暗号，组装真实的携程搜索直达链接 */}
              {streamText.replace(
                /【酒店：(.*?)】/g, 
                '[👉一键查询：$1真实房价与房态](https://m.ctrip.com/webapp/hotel/city?keyword=$1)'
              )}
            </ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;