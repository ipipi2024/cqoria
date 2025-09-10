export default function VerifyRequestPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-white shadow-md rounded-lg border border-gray-200 p-6">
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26c.3.16.67.16.97 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Check your email</h1>
            <p className="text-gray-600 mb-4">
              A sign in link has been sent to your email address.
            </p>
            <p className="text-sm text-gray-500">
              Click the link in your email to complete the sign in process.
              If you don&apos;t see the email, check your spam folder.
            </p>
          </div>
          
          <div className="mt-6 text-center">
            <a 
              href="/auth/signin" 
              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              Back to sign in
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}