import { View } from '../types';
import { Building2, Code2, ShieldAlert } from 'lucide-react';

export default function Solutions() {
  return (
    <div className="py-6 pb-12 px-4 sm:px-6 md:px-8 overflow-y-auto w-full h-full custom-scrollbar">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-on-surface mb-3 sm:mb-4">Solutions for Every Team</h1>
          <p className="text-sm sm:text-base md:text-body-lg font-body-lg text-on-surface-variant max-w-2xl mx-auto">
            RepoGuard adapts to your organizational structure, providing the right tools for the right people.
          </p>
        </div>

        <div className="space-y-4 sm:space-y-6">
          <div className="glass-card rounded-2xl p-5 sm:p-8 flex flex-col sm:flex-row gap-4 sm:gap-6 items-start sm:items-center">
            <div className="w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl sm:rounded-2xl bg-primary-container text-primary flex items-center justify-center shrink-0">
              <Code2 className="w-5 h-5 sm:w-7 sm:h-7 md:w-8 md:h-8" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-on-surface mb-1.5 sm:mb-2">For Developers</h3>
              <p className="text-on-surface-variant text-xs sm:text-sm leading-relaxed">
                Stay in your flow state. RepoGuard integrates directly into your PRs, flagging vulnerabilities and automatically suggesting AI-generated fixes before you merge. No more context switching or hunting for security documentation.
              </p>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 sm:p-8 flex flex-col sm:flex-row gap-4 sm:gap-6 items-start sm:items-center">
            <div className="w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl sm:rounded-2xl bg-warning/20 text-warning flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5 sm:w-7 sm:h-7 md:w-8 md:h-8" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-on-surface mb-1.5 sm:mb-2">For Security Teams</h3>
              <p className="text-on-surface-variant text-xs sm:text-sm leading-relaxed">
                Get a bird's-eye view of your entire organization's security posture. Write custom regex policies to hunt for proprietary secrets, track vulnerability trends over time, and export compliance reports for audits with a single click.
              </p>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 sm:p-8 flex flex-col sm:flex-row gap-4 sm:gap-6 items-start sm:items-center">
            <div className="w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl sm:rounded-2xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 sm:w-7 sm:h-7 md:w-8 md:h-8" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-on-surface mb-1.5 sm:mb-2">For Engineering Leaders</h3>
              <p className="text-on-surface-variant text-xs sm:text-sm leading-relaxed">
                Enforce security standards across hundreds of repositories effortlessly. Use our analytics dashboard to track remediation velocity and ensure your teams are shipping secure code on time.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
