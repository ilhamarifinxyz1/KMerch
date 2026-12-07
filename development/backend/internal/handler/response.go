package handler

import (
	"encoding/json"
	"net/http"
)

type apiSuccess struct {
	Success bool `json:"success"`
	Data    any  `json:"data"`
}

type apiErrorBody struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

type apiError struct {
	Success bool         `json:"success"`
	Error   apiErrorBody `json:"error"`
}

func WriteJSON(w http.ResponseWriter, status int, data any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(apiSuccess{
		Success: true,
		Data:    data,
	})
}

func WriteError(w http.ResponseWriter, status int, code, message string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(apiError{
		Success: false,
		Error: apiErrorBody{
			Code:    code,
			Message: message,
		},
	})
}
