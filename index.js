import http from 'http';
import fetch from 'node-fetch';

// 配置API Key
const API_KEY = process.env.API_KEY || '42a1c18833e9bd5d2a31eea80efb14dd';
const BASE_URL = 'https://api.tanshuapi.com/api/car/v1';

// 处理API请求
async function handleApiRequest(endpoint, params) {
  try {
    const url = new URL(`${BASE_URL}/${endpoint}`);
    url.searchParams.append('key', API_KEY);
    
    // 添加其他参数
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, value);
      }
    });

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`API请求失败: ${response.status} ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('API请求错误:', error);
    return {
      code: 500,
      msg: `API请求失败: ${error.message}`
    };
  }
}

// 处理MCP请求
async function handleMcpRequest(request) {
  const { toolCall } = request;
  const { name, params = {} } = toolCall;
  
  let result;
  switch (name) {
    case 'carBrand':
      result = await handleApiRequest('carBrand', {});
      break;
    case 'carSeries':
      result = await handleApiRequest('carSeries', { brand_id: params.brand_id });
      break;
    case 'carList':
      result = await handleApiRequest('carList', { series_id: params.series_id });
      break;
    case 'carDetail':
      result = await handleApiRequest('carDetail', { cid: params.cid });
      break;
    default:
      return {
        toolCallResult: {
          name,
          result: {
            code: 404,
            msg: `不支持的工具: ${name}`
          },
          status: 'error'
        }
      };
  }

  return {
    toolCallResult: {
      name,
      result,
      status: result.code === 1 ? 'success' : 'error'
    }
  };
}

// 创建HTTP服务器
const server = http.createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  
  if (req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    
    req.on('end', async () => {
      try {
        const request = JSON.parse(body);
        const response = await handleMcpRequest(request);
        res.statusCode = 200;
        res.end(JSON.stringify(response));
      } catch (error) {
        console.error('请求处理错误:', error);
        res.statusCode = 400;
        res.end(JSON.stringify({
          error: '无效的请求格式'
        }));
      }
    });
  } else {
    res.statusCode = 405;
    res.end(JSON.stringify({
      error: '只支持POST方法'
    }));
  }
});

// 启动服务器
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`车辆车型查询MCP Server运行在 http://localhost:${PORT}`);
  console.log('支持的工具: carBrand, carSeries, carList, carDetail');
});