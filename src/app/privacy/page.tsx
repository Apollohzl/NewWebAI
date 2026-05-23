'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

export default function Privacy() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* 粒子背景 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(10)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-purple-400 rounded-full opacity-10"
            initial={{
              x: Math.random() * 100 + '%',
              y: Math.random() * 100 + '%',
            }}
            animate={{
              x: [Math.random() * 100 + '%', Math.random() * 100 + '%', Math.random() * 100 + '%'],
              y: [Math.random() * 100 + '%', Math.random() * 100 + '%', Math.random() * 100 + '%'],
              opacity: [0.05, 0.15, 0.05],
            }}
            transition={{
              duration: Math.random() * 10 + 15,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        ))}
      </div>

      {/* 浮动光晕 */}
      <motion.div
        className="absolute w-96 h-96 bg-purple-300 rounded-full blur-3xl opacity-10"
        style={{ top: '10%', left: '5%' }}
        animate={{ y: [-30, 30, -30], x: [-20, 20, -20], scale: [1, 1.1, 1] }}
        transition={{ duration: 8, repeat: Infinity, delay: 0, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute w-80 h-80 bg-blue-300 rounded-full blur-3xl opacity-10"
        style={{ top: '60%', right: '5%' }}
        animate={{ y: [-30, 30, -30], scale: [1, 1.1, 1] }}
        transition={{ duration: 8, repeat: Infinity, delay: 2, ease: 'easeInOut' }}
      />

      {/* 导航栏 */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-purple-100 shadow-sm">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex justify-between items-center h-16 md:h-20">
            <motion.div className="flex items-center space-x-3" whileHover={{ scale: 1.05 }}>
              <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-purple-500">
                <img src="/logo.png" alt="Moxi" className="w-full h-full object-cover" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Moxi
              </span>
            </motion.div>

            <div className="hidden md:flex items-center space-x-8">
              {['首页', 'AI工具', '博客', '产品', 'API文档', '关于'].map((item, i) => (
                <motion.div
                  key={item}
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Link
                    href={
                      item === '首页' ? '/' :
                      item === 'AI工具' ? '/ai-tools' :
                      item === '博客' ? '/blog' :
                      item === '产品' ? '/products' :
                      item === 'API文档' ? '/api-docs' :
                      '/about'
                    }
                    className={`text-gray-600 hover:text-purple-600 transition-colors relative group ${item === '隐私政策' ? 'text-purple-600 font-medium' : ''}`}
                  >
                    {item}
                    <span className={`absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300 ${item === '隐私政策' ? 'w-full' : 'group-hover:w-full'}`}></span>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </nav>

      {/* 隐私政策内容 */}
      <section className="py-16">
        <div className="container mx-auto px-4 lg:px-8 max-w-4xl">
          <motion.div
            className="bg-white rounded-2xl shadow-xl p-8 md:p-12 border border-purple-100"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-3xl md:text-4xl font-bold mb-8 text-center">
              <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Moxi 隐私政策
              </span>
            </h1>
            
            <div className="prose prose-lg max-w-none text-gray-600">
              <p className="mb-6">
                墨希の工作室（以下简称"我们"）深知个人信息对您的重要性，并会尽全力保护您的个人信息安全可靠。我们致力于维持您对我们的信任，恪守以下原则，保护您的个人信息：权责一致原则、目的明确原则、选择同意原则、最小必要原则、确保安全原则、主体参与原则、公开透明原则等。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">1. 我们如何收集和使用您的个人信息</h2>
              <p className="mb-4">
                我们会遵循正当、合法、必要的原则，仅为实现产品功能，向您提供服务之目的，收集和使用您的个人信息。
              </p>
              
              <h3 className="text-xl font-semibold text-gray-800 mt-6 mb-3">1.1 账户注册与登录</h3>
              <p className="mb-4">
                当您注册和登录Moxi账户时，我们需要收集您的：
              </p>
              <ul className="list-disc pl-6 mb-4">
                <li>用户名：用于创建您的唯一身份标识</li>
                <li>邮箱地址：用于账户验证、登录和重要通知</li>
                <li>密码：用于保护您的账户安全</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mt-6 mb-3">1.2 AI服务使用</h3>
              <p className="mb-4">
                当您使用我们的AI服务时，我们可能收集：
              </p>
              <ul className="list-disc pl-6 mb-4">
                <li>您的输入内容：用于AI模型处理和生成响应</li>
                <li>交互记录：用于改善服务质量和用户体验</li>
                <li>使用偏好：用于个性化服务推荐</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mt-6 mb-3">1.3 技术信息收集</h3>
              <p className="mb-4">
                我们会自动收集您访问和使用我们服务的技术信息，包括：
              </p>
              <ul className="list-disc pl-6 mb-4">
                <li>设备信息：设备型号、操作系统版本、唯一设备标识符</li>
                <li>网络信息：IP地址、网络类型、运营商信息</li>
                <li>服务使用信息：访问时间、访问页面、点击记录、错误日志</li>
              </ul>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">2. 我们如何使用Cookie和同类技术</h2>
              <p className="mb-4">
                我们使用Cookie和类似技术来改善您的用户体验。Cookie可以帮助我们：
              </p>
              <ul className="list-disc pl-6 mb-4">
                <li>记住您的登录状态和偏好设置</li>
                <li>分析网站流量和使用情况</li>
                <li>提供个性化内容和广告</li>
                <li>确保网站安全运行</li>
              </ul>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">3. 我们如何共享、转让、公开披露您的个人信息</h2>
              
              <h3 className="text-xl font-semibold text-gray-800 mt-6 mb-3">3.1 共享</h3>
              <p className="mb-4">
                我们不会向其他任何公司、组织和个人分享您的个人信息，但以下情况除外：
              </p>
              <ul className="list-disc pl-6 mb-4">
                <li>在获取明确同意的情况下分享</li>
                <li>根据法律法规、法律程序的要求</li>
                <li>在涉及合并、收购或破产清算时</li>
              </ul>

              <h3 className="text-xl font-semibold text-gray-800 mt-6 mb-3">3.2 转让</h3>
              <p className="mb-4">
                我们不会将您的个人信息转让给任何公司、组织和个人，但以下情况除外：
              </p>
              <ul className="list-disc pl-6 mb-4">
                <li>获得您的明确同意</li>
                <li>根据适用的法律法规、法律程序的要求</li>
              </ul>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">4. 我们如何保护您的个人信息</h2>
              <p className="mb-4">
                我们已使用符合业界标准的安全防护措施保护您提供的个人信息，防止数据遭到未经授权访问、公开披露、使用、修改、损坏或丢失。我们会采取一切合理可行的措施，保护您的个人信息。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">5. 您的权利</h2>
              <p className="mb-4">
                按照中国相关的法律、法规、标准，以及其他国家、地区的通行做法，我们保障您对自己的个人信息行使以下权利：
              </p>
              <ul className="list-disc pl-6 mb-4">
                <li>访问您的个人信息</li>
                <li>更正您的个人信息</li>
                <li>删除您的个人信息</li>
                <li>改变您授权同意的范围</li>
                <li>注销账户</li>
              </ul>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">6. 我们如何处理儿童的个人信息</h2>
              <p className="mb-4">
                我们非常重视对未成年人个人信息的保护。如果您是18周岁以下的未成年人，在使用我们的产品和服务前，应事先取得您家长或法定监护人的同意。如您是未成年人的监护人，当您对您所监护的未成年人的个人信息处理存在疑问时，请通过本隐私政策公布的联系方式与我们联系。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">7. 隐私政策的更新</h2>
              <p className="mb-4">
                我们可能适时更新本隐私政策的条款，该等更新构成本隐私政策的一部分。如该等更新造成您在本隐私政策下权利的实质减少，我们将在更新生效前通过在主页上显著位置提示或向您发送电子邮件或以其他方式通知您，在该种情况下，若您继续使用我们的服务，即表示同意受经修订的本隐私政策的约束。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">8. 如何联系我们</h2>
              <p className="mb-4">
                如果您对本隐私政策有任何疑问、意见或建议，请通过以下方式与我们联系：<br/>
                邮箱：959855534@qq.com<br/>
                网址：https://hzliflow.ken520.top/
              </p>

              <div className="mt-8 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-100">
                <p className="text-sm text-gray-600 text-center">
                  最后更新日期：2025年12月31日
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 页脚 */}
      <footer className="bg-white border-t border-purple-100">
        <div className="container mx-auto px-4 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-purple-500">
                  <img src="/logo.png" alt="Moxi" className="w-full h-full object-cover" />
                </div>
                <span className="text-lg font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Moxi
                </span>
              </div>
              <p className="text-gray-600 leading-relaxed">
                墨希の工作室打造的智能AI平台，为您的业务提供智能化解决方案。
              </p>
            </div>
            <div>
              <h4 className="text-gray-800 font-semibold mb-4">产品</h4>
              <ul className="space-y-2">
                {['AI对话', 'AI图像生成', 'AI视频生成', '博客'].map((item) => (
                  <li key={item}>
                    <Link href={item === 'AI对话' ? '/new-chat' : item === 'AI图像生成' ? '/ai-ig' : item === 'AI视频生成' ? '/ai-v' : '/blog'} className="text-gray-600 hover:text-purple-600 transition-colors">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-gray-800 font-semibold mb-4">资源</h4>
              <ul className="space-y-2">
                {['API文档', '使用指南', '技术博客', '社区支持'].map((item) => (
                  <li key={item}>
                    <Link href="/api-docs" className="text-gray-600 hover:text-purple-600 transition-colors">
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-gray-800 font-semibold mb-4">联系方式</h4>
              <ul className="space-y-2 text-gray-600">
                <li>邮箱：959855534@qq.com</li>
                <li>网址：hzliflow.ken520.top</li>
                <li>公司：墨希の工作室</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-purple-100 mt-10 pt-8 text-center text-gray-500">
            <p>© 2025 墨希の工作室. 保留所有权利.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
