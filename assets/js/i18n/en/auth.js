/* UniChat · English · auth module strings (login, register, verify…). OWNER: Dev 1 */
UC.i18n.add('en', {
  auth: {
    brand: { headline: 'One place for your studies and your campus life.',
             lead: 'Official announcements, course channels, study groups and student life, built for the University of Prishtina.',
             f1: { t: 'Verified announcements', s: 'From faculties, professors and the student council' },
             f2: { t: 'Chat with anyone', s: 'Classmates, professors and study groups' },
             f3: { t: 'Everything for your courses', s: 'Schedule, deadlines, notes and office hours' },
             legal: '© 2026 UniChat · Terms · Privacy · Help' },
    login: { title: 'Welcome back', subtitle: 'Log in with your university email to continue.', email: 'University email', emailPh: 'name.surname@student.uni-pr.edu',
             password: 'Password', show: 'Show password', hide: 'Hide password', remember: 'Remember me', forgot: 'Forgot password?', submit: 'Log in', or: 'or',
             sso: 'Continue with UP student account (SSO)', ssoMock: 'SSO is a demo button in this prototype.', noAccount: 'New to UniChat?', create: 'Create an account',
             demo: 'Demo accounts (password: demo1234)' },
    err: { required: 'This field is required.', email: 'Enter a valid email address.', invalid: 'Email or password is incorrect.',
           locked: 'Too many attempts. Try again in {s} seconds.', generic: 'We could not log you in. Please try again.' }
  }
});
UC.i18n.add('en', { auth: { back: 'Back to login', reg: { title: 'Create your account', s1: '1 · Account', s2: '2 · Studies', s3: '3 · Role', first: 'First name', last: 'Last name', faculty: 'Faculty', program: 'Program', year: 'Year of study', y1: 'Year 1', y2: 'Year 2', y3: 'Year 3', ymaster: 'Master', yphd: 'PhD', iam: 'I am a...', instant: 'Instant access', needs: 'Needs verification', confirm: 'Confirm password', terms: 'I agree to the Terms and the Community guidelines', submit: 'Create account', have: 'Already have an account?', login: 'Log in' }, verify: { title: 'Check your inbox', to: 'We sent a 6-digit code to {email}', digit: 'Code digit', submit: 'Verify email', wait: 'Resend code in {time}', resend: 'Resend code', resent: 'A new code was sent.', change: 'Wrong email? Change it' }, forgot: { title: 'Forgot password?', sub: 'Enter your university email and we’ll send you a reset link.', submit: 'Send reset link', sent: 'If an account exists, a reset link was sent.' }, reset: { title: 'Set a new password', password: 'New password', submit: 'Update password', rules: '8+ characters, number and symbol', level0: 'Weak', level1: 'Weak', level2: 'Fair', level3: 'Good', level4: 'Strong' }, done: { title: 'Password updated', sub: 'You can now log in with your new password. Other devices were signed out.' }, err: { uniEmail: 'Use your university email (@student.uni-pr.edu or @uni-pr.edu).', match: 'Passwords do not match.', terms: 'Accept the terms to continue.', taken: 'An account with this email already exists.', partial: 'Enter all 6 digits.', expired: 'The code expired. Request a new one.', code: 'That code is not correct.' } } });
