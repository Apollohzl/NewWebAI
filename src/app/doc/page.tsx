import ApiDoc from '@/components/ApiDoc';

export const metadata = {
  title: 'API 文档 · 全参数说明',
  description:
    '图像 API 全参数中文说明：文生图 generations、图片编辑 edits、上传图转链接、模型列表、账户余额与图片代理端点，含参数表、响应字段、错误码与示例。',
};

export default function DocPage() {
  return <ApiDoc />;
}
