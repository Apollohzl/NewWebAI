'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

export default function Disclaimer() {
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
                    className={`text-gray-600 hover:text-purple-600 transition-colors relative group ${item === '免责声明' ? 'text-purple-600 font-medium' : ''}`}
                  >
                    {item}
                    <span className={`absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300 ${item === '免责声明' ? 'w-full' : 'group-hover:w-full'}`}></span>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </nav>

      {/* 免责声明内容 */}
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
                免责声明
              </span>
            </h1>
            
            <div className="prose prose-lg max-w-none text-gray-600">
              <p className="text-center font-semibold mb-6">
                请仔细阅读以下免责声明
              </p>

              <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-l-4 border-yellow-400 p-4 mb-6 rounded-r-xl">
                <p className="text-gray-700">
                  <strong>重要提示：</strong>使用 Moxi 平台前，请务必仔细阅读并充分理解本免责声明的全部内容。您开始使用本平台，即表示您已充分理解并同意本免责声明的全部内容。
                </p>
              </div>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">1. AI服务性质说明</h2>
              <p className="mb-4">
                Moxi 平台提供的人工智能服务是基于机器学习和深度学习技术构建的。AI生成的内容可能包含不准确、不完整或有误导性的信息。用户在使用AI服务时应保持批判性思维，独立判断信息的真实性和适用性。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">2. 内容准确性免责</h2>
              <p className="mb-4">
                2.1 我们不对AI生成的内容的准确性、完整性、可靠性或适用性作任何保证。<br/>
                2.2 AI生成的内容不应被视为专业建议，包括但不限于医疗、法律、金融、技术等专业领域的建议。<br/>
                2.3 用户不应依赖AI生成的内容做出重要决策，如有需要，应咨询相关领域的专业人士。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">3. 服务可用性免责</h2>
              <p className="mb-4">
                3.1 我们不保证服务的持续可用性，服务可能因系统维护、技术故障、不可抗力等因素暂时或永久中断。<br/>
                3.2 对于因服务中断、延迟或不可用而导致的任何损失，我们不承担责任。<br/>
                3.3 我们保留随时修改、暂停或终止全部或部分服务的权利，无需事先通知用户。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">4. 数据安全免责</h2>
              <p className="mb-4">
                4.1 虽然我们采取了合理的安全措施保护用户数据，但无法保证数据的绝对安全。<br/>
                4.2 对于因黑客攻击、病毒感染、系统漏洞等不可控因素导致的数据泄露或损失，我们在法律允许的范围内不承担责任。<br/>
                4.3 用户应对自己的账户信息保密，并对因账户泄露导致的损失承担责任。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">5. 第三方链接免责</h2>
              <p className="mb-4">
                我们的网站可能包含指向第三方网站或资源的链接。这些第三方网站不受我们控制，我们不对这些第三方网站的内容、隐私政策或做法承担责任。访问任何第三方网站的风险由用户自行承担。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">6. 知识产权免责</h2>
              <p className="mb-4">
                6.1 用户在使用AI服务时输入的内容，应确保不侵犯任何第三方的知识产权。<br/>
                6.2 AI生成的内容可能包含与现有作品相似的内容，用户应自行判断是否存在侵权风险。<br/>
                6.3 对于用户因使用AI生成内容而引发的知识产权纠纷，我们不承担责任。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">7. 损害责任限制</h2>
              <p className="mb-4">
                在法律允许的最大范围内，我们不对以下情况承担责任：
              </p>
              <ul className="list-disc pl-6 mb-4">
                <li>间接、偶然、特殊或后果性损害</li>
                <li>利润损失、数据丢失、商誉损失</li>
                <li>因使用或无法使用服务而导致的任何损失</li>
                <li>因第三方行为而导致的任何损失</li>
              </ul>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">8. 用户行为责任</h2>
              <p className="mb-4">
                8.1 用户应对其使用本平台的行为独立承担责任。<br/>
                8.2 用户不得利用本平台从事任何违法或不当行为。<br/>
                8.3 如因用户行为导致任何第三方损失或法律纠纷，用户应自行承担全部责任。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">9. 法律适用与争议解决</h2>
              <p className="mb-4">
                9.1 本免责声明适用中华人民共和国法律。<br/>
                9.2 如因使用本平台产生争议，应首先友好协商解决；协商不成的，任何一方均可向被告所在地人民法院提起诉讼。
              </p>

              <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">10. 其他条款</h2>
              <p className="mb-4">
                10.1 本免责声明构成用户与我们就使用 Moxi 平台达成的完整协议。<br/>
                10.2 如本免责声明的任何条款被认定为无效或不可执行，不影响其他条款的效力。<br/>
                10.3 我们保留随时修改本免责声明的权利，修改后的声明将在本页面发布并立即生效。
              </p>

              <div className="mt-8 p-4 bg-gradient-to-r from-red-50 to-pink-50 border-l-4 border-red-400 rounded-r-xl">
                <p className="text-gray-700 font-semibold">
                  特别声明：本免责声明的解释权归墨希の工作室所有。
                </p>
              </div>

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
