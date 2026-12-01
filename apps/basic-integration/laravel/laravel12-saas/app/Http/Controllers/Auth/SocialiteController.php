<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Exception;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Facades\Socialite;
use PostHog\Laravel\Facades\PostHog;

class SocialiteController extends Controller
{
    public function redirect($provider)
    {
        return Socialite::driver($provider)->redirect();
    }

    public function callback($provider)
    {
        try {
            $socialUser = Socialite::driver($provider)->user();
        } catch (Exception $e) {
            return redirect('/login')->withErrors(['error' => 'Unable to login using '.$provider]);
        }

        $user = User::where([
            'provider' => $provider,
            'provider_id' => $socialUser->getId(),
        ])->first();

        $isNewUser = ! $user;

        if ($isNewUser) {
            $user = User::create([
                'name' => $socialUser->getName(),
                'email' => $socialUser->getEmail(),
                'provider' => $provider,
                'provider_id' => $socialUser->getId(),
                'password' => bcrypt(str()->random(16)),
            ]);
        }

        Auth::login($user);

        PostHog::identify([
            'distinctId' => $user->getPostHogDistinctId(),
            'properties' => $user->getPostHogProperties(),
        ]);

        if ($isNewUser) {
            PostHog::capture('user_signed_up', [
                'signup_method' => $provider,
            ], $user->getPostHogDistinctId());
        }

        PostHog::capture('user_logged_in', [
            'login_method' => $provider,
        ], $user->getPostHogDistinctId());

        return redirect('/dashboard');
    }
}
