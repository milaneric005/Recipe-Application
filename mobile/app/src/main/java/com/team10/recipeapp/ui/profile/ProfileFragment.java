package com.team10.recipeapp.ui.profile;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;

import com.team10.recipeapp.R;
import com.team10.recipeapp.ui.auth.AuthActivity;
import com.team10.recipeapp.viewmodel.AuthViewModel;

public class ProfileFragment extends Fragment {

    public ProfileFragment() {
        super(R.layout.fragment_profile);
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);

        AuthViewModel viewModel = new ViewModelProvider(requireActivity()).get(AuthViewModel.class);

        view.findViewById(R.id.btn_logout).setOnClickListener(v -> {
            viewModel.logout();
            Intent intent = new Intent(requireContext(), AuthActivity.class);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            startActivity(intent);
        });
    }
}