package com.team10.recipeapp.ui.auth;

import android.os.Bundle;
import android.view.View;
import android.widget.EditText;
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

public class ForgotPasswordFragment extends Fragment {

    private AuthViewModel viewModel;

    public ForgotPasswordFragment() {
        super(R.layout.fragment_forgot_password);
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);

        viewModel = new ViewModelProvider(requireActivity()).get(AuthViewModel.class);

        EditText etEmail = view.findViewById(R.id.et_email);
        MaterialButton btnSend = view.findViewById(R.id.btn_send_reset);
        LinearProgressIndicator progress = view.findViewById(R.id.progress);

        btnSend.setOnClickListener(v -> viewModel.resetPassword(etEmail.getText().toString()));

        viewModel.getLoading().observe(getViewLifecycleOwner(), isLoading -> {
            progress.setVisibility(isLoading ? View.VISIBLE : View.INVISIBLE);
            btnSend.setEnabled(!isLoading);
        });

        viewModel.getEvent().observe(getViewLifecycleOwner(), e -> {
            AuthViewModel.AuthEvent event = e.getIfNotHandled();
            if (event == null) {
                return;
            }
            if (event.type == AuthViewModel.AuthEvent.Type.RESET_EMAIL_SENT) {
                Toast.makeText(requireContext(), R.string.reset_sent, Toast.LENGTH_LONG).show();
                NavHostFragment.findNavController(this).popBackStack();
            } else if (event.type == AuthViewModel.AuthEvent.Type.ERROR) {
                Toast.makeText(requireContext(),
                        AuthErrors.getMessage(requireContext(), event.errorCode),
                        Toast.LENGTH_LONG).show();
            }
        });
    }
}