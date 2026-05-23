'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

export default function Terms() {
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
                    className={`text-gray-600 hover:text-purple-600 transition-colors relative group ${item === '服务条款' ? 'text-purple-600 font-medium' : ''}`}
                  >
                    {item}
                    <span className={`absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300 ${item === '服务条款' ? 'w-full' : 'group-hover:w-full'}`}></span>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </nav>

      {/* 服务条款内容 */}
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
                Moxi 服务条款
              </span>
            </h1>
            
            <div className="prose prose-lg max-w-none text-gray-600">
              <p className="mb-6">
                欢迎使用Moxi平台。本服务条款（以下简称"条款"）是您（以下简称"用户"）与墨希の工作室（以下简称"我们"）之间关于使用Moxi服务的法律协议。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">1. 服务说明</h2>
              <p className="mb-4">
                Moxi是一个由人工智能技术驱动的综合性平台，提供包括但不限于AI智能博客、智能电商平台、数据分析、AI工具等服务。我们保留随时修改、暂停或终止全部或部分服务的权利。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">2. 用户注册与账户</h2>
              <p className="mb-4">
                2.1 用户在注册过程中必须提供真实、准确、完整的个人信息。<br/>
                2.2 用户有责任维护账户和密码的保密性，并对在账户下的所有活动承担责任。<br/>
                2.3 如发现任何未经授权使用账户的情况，应立即通知我们。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">3. 用户行为规范</h2>
              <p className="mb-4">
                用户同意不会：
              </p>
              <ul className="list-disc pl-6 mb-4">
                <li>违反任何适用的法律法规</li>
                <li>侵犯他人的知识产权、隐私权或其他合法权益</li>
                <li>发布、传播违法、有害、威胁、辱骂、骚扰、诽谤、淫秽或其他不当内容</li>
                <li>干扰或破坏服务的正常运行</li>
                <li>试图获取未经授权访问系统或数据</li>
                <li>使用服务进行任何商业目的，除非获得我们明确的书面许可</li>
              </ul>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">4. 知识产权</h2>
              <p className="mb-4">
                4.1 Moxi平台及其所有内容、功能、特性均受知识产权法保护，包括但不限于著作权、商标权、专利权等。<br/>
                4.2 用户在使用服务过程中生成的内容，用户保留知识产权，但授予我们在平台运营所需的范围内的使用权。<br/>
                4.3 用户不得复制、修改、分发、展示、执行、创建衍生作品或以任何方式利用我们的知识产权。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">5. 隐私保护</h2>
              <p className="mb-4">
                我们重视用户隐私，个人信息的收集、使用和保护将遵循我们的隐私政策。使用本服务即表示您同意按照隐私政策处理您的个人信息。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">6. 服务可用性</h2>
              <p className="mb-4">
                6.1 我们努力确保服务的持续可用性，但不保证服务不会中断或无错误。<br/>
                6.2 我们可能定期进行系统维护，可能导致服务暂时中断。<br/>
                6.3 对于因服务不可用而导致的任何损失，我们不承担责任，除非法律另有规定。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">7. 免责声明</h2>
              <p className="mb-4">
                7.1 服务按"现状"提供，我们不提供任何明示或暗示的保证。<br/>
                7.2 对于AI生成的内容，我们不对准确性、完整性或适用性作任何保证。<br/>
                7.3 用户使用AI服务所产生的任何后果由用户自行承担。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">8. 责任限制</h2>
              <p className="mb-4">
                在法律允许的最大范围内，我们不对任何间接、偶然、特殊或后果性损害承担责任，无论是否基于保证、合同、侵权行为或其他法律理论。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">9. 服务变更与终止</h2>
              <p className="mb-4">
                9.1 我们保留随时修改或终止服务的权利，无需事先通知用户。<br/>
                9.2 我们也可能随时修改这些条款。修改后的条款将在本页面发布，并立即生效。<br/>
                9.3 如果您不同意修改后的条款，应停止使用服务。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">10. 争议解决</h2>
              <p className="mb-4">
                10.1 本条款受中华人民共和国法律管辖。<br/>
                10.2 如发生争议，双方应首先友好协商解决；协商不成的，任何一方均可向我们所在地人民法院提起诉讼。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">11. 联系我们</h2>
              <p className="mb-4">
                如您对本服务条款有任何疑问或建议，请通过以下方式联系我们：<br/>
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
