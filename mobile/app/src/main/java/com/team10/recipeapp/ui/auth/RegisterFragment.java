package com.team10.recipeapp.ui.auth;

import android.os.Bundle;
import android.view.View;
import android.widget.EditText;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.fragment.NavHostFragment;

import com.google.android.material.button.MaterialButton;
import com.google.android.material.progressindicator.LinearProgressIndicator;
import com.team10.recipeapp.R;
import com.team10.recipeapp.viewmodel.AuthViewModel;

public class RegisterFragment extends Fragment {

    private AuthViewModel viewModel;

    public RegisterFragment() {
        super(R.layout.fragment_register);
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);

        viewModel = new ViewModelProvider(requireActivity()).get(AuthViewModel.class);

        EditText etUsername = view.findViewById(R.id.et_username);
        EditText etEmail = view.findViewById(R.id.et_email);
        EditText etPassword = view.findViewById(R.id.et_password);
        EditText etConfirm = view.findViewById(R.id.et_confirm_password);
        MaterialButton btnRegister = view.findViewById(R.id.btn_register);
        LinearProgressIndicator progress = view.findViewById(R.id.progress);
        TextView tvBack = view.findViewById(R.id.tv_back_to_login);

        btnRegister.setOnClickListener(v -> viewModel.register(
                etUsername.getText().toString(),
                etEmail.getText().toString(),
                etPassword.getText().toString(),
                etConfirm.getText().toString()));

        tvBack.setOnClickListener(v ->
                NavHostFragment.findNavController(this).popBackStack());

        viewModel.getLoading().observe(getViewLifecycleOwner(), isLoading -> {
            progress.setVisibility(isLoading ? View.VISIBLE : View.INVISIBLE);
            btnRegister.setEnabled(!isLoading);
        });

        viewModel.getEvent().observe(getViewLifecycleOwner(), e -> {
            AuthViewModel.AuthEvent event = e.getIfNotHandled();
            if (event == null) {
                return;
            }
            if (event.type == AuthViewModel.AuthEvent.Type.REGISTER_SUCCESS) {
                Toast.makeText(requireContext(), R.string.register_success, Toast.LENGTH_LONG).show();
                NavHostFragment.findNavController(this).popBackStack();
            } else if (event.type == AuthViewModel.AuthEvent.Type.ERROR) {
                Toast.makeText(requireContext(),
                        AuthErrors.getMessage(requireContext(), event.errorCode),
                        Toast.LENGTH_LONG).show();
            }
        });
    }
}