export default function MaintenancePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-8 shadow-2xl border border-white/20">
          <div className="mb-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-yellow-500/20 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-yellow-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
                />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">
              Under Maintenance
            </h1>
            <p className="text-gray-300 mb-6">
              We&apos;re currently performing scheduled maintenance to improve your experience.
            </p>
          </div>

          <div className="space-y-4">
            <div className="text-sm text-gray-400">
              <p>We&apos;ll be back online shortly.</p>
              <p>Thank you for your patience.</p>
            </div>

            <div className="pt-4 border-t border-white/10">
              <p className="text-xs text-gray-500">
                If you need immediate assistance, please contact support.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}