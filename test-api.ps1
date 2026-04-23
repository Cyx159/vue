# 后端代理测试脚本
# 用于验证天气 API 代理是否正常工作

# 测试健康检查
echo "=== 测试 1: 健康检查 ==="
curl -s http://localhost:3001/health | ConvertFrom-Json | ConvertTo-Json

echo ""
echo "=== 测试 2: 获取北京实时天气 ==="
curl -s "http://localhost:3001/api/weather/now?location=101010100" | ConvertFrom-Json | ConvertTo-Json

echo ""
echo "=== 测试 3: 获取北京3天天气预报 ==="
curl -s "http://localhost:3001/api/weather/3d?location=101010100" | ConvertFrom-Json | ConvertTo-Json

echo ""
echo "=== 测试完成 ==="
