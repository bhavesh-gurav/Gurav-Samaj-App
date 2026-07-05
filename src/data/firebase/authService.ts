import {
    signInWithPhoneNumber,
    RecaptchaVerifier,
    onAuthStateChanged,
    signOut,
    User,
    ApplicationVerifier,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword
} from 'firebase/auth';
import { auth } from './config';

/**
 * Validates whether the number is a valid 10-digit Indian mobile number.
 */
export const isValidIndianMobileNumber = (mobile: string): boolean => {
    return /^[6-9]\d{9}$/.test(mobile.trim());
};

export interface ConfirmationResultMock {
    confirm: (code: string) => Promise<{ user: User }>;
}

/**
 * Sends an OTP to the specified Indian mobile number.
 * Uses Firebase Phone Authentication `signInWithPhoneNumber`.
 * If recaptchaVerifier is null/undefined (for development fallback), returns a simulated handler.
 */
export const sendOTP = async (
    mobileNumber: string,
    recaptchaVerifier?: any
): Promise<any> => {
    const trimmedNumber = mobileNumber.trim();
    if (!isValidIndianMobileNumber(trimmedNumber)) {
        throw new Error('Invalid mobile number. Please enter a valid 10-digit Indian mobile number.');
    }

    const fullPhoneNumber = `+91${trimmedNumber}`;
    console.log('[Auth] Sending OTP to:', fullPhoneNumber);

    if (!recaptchaVerifier) {
        // DEVELOPMENT FALLBACK MODE:
        // If no reCAPTCHA verifier is available (e.g. running in simple Expo Go local development),
        // we simulate OTP verification to prevent blocking developer UI workflows.
        console.warn('[Auth] No RecaptchaVerifier provided. Falling back to Dev Simulated OTP verification.');
        
        return {
            confirm: async (code: string) => {
                if (code === '123456') {
                    console.log('[Auth] Dev mock verification code confirmed! Authenticating on backend...');
                    
                    const email = `${trimmedNumber}@guravsamaj.app`;
                    const password = `${trimmedNumber}_gurav_secure`;
                    
                    try {
                        const result = await signInWithEmailAndPassword(auth, email, password);
                        return { user: result.user };
                    } catch (e: any) {
                        if (e.code === 'auth/user-not-found' || e.code === 'auth/invalid-credential') {
                            const result = await createUserWithEmailAndPassword(auth, email, password);
                            return { user: result.user };
                        }
                        throw e;
                    }
                } else {
                    throw new Error('Invalid verification code. Use 123456 in dev mode.');
                }
            }
        };
    }

    // PRODUCTION MODE:
    try {
        const confirmationResult = await signInWithPhoneNumber(auth, fullPhoneNumber, recaptchaVerifier);
        console.log('[Auth] OTP Sent successfully');
        return confirmationResult;
    } catch (error: any) {
        console.error('[Auth] Error sending OTP:', error?.code, error?.message);
        throw error;
    }
};

/**
 * Returns the current authenticated user.
 */
export const getCurrentUser = (): User | null => {
    return auth.currentUser;
};

/**
 * Returns the current user's UID or null.
 */
export const getCurrentUserId = (): string | null => {
    return auth.currentUser?.uid ?? null;
};

/**
 * Subscribe to auth state changes.
 */
export const onAuthChanged = (callback: (user: User | null) => void) => {
    return onAuthStateChanged(auth, callback);
};

/**
 * Sign out the current user.
 */
export const logout = async (): Promise<void> => {
    await signOut(auth);
};
