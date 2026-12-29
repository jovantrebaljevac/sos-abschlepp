import Foundation

enum APIClientError: LocalizedError {
    case invalidURL
    case serverError(String)

    var errorDescription: String? {
        switch self {
        case .invalidURL:
            return "Ungültige Server-Adresse."
        case .serverError(let msg):
            return msg
        }
    }
}

struct APIClient {
    let baseUrl: String

    private func makeURL(_ path: String) throws -> URL {
        let cleaned = baseUrl.trimmingCharacters(in: .whitespacesAndNewlines)
            .trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard let url = URL(string: "\(cleaned)\(path)") else {
            throw APIClientError.invalidURL
        }
        return url
    }

    func ping() async throws -> Bool {
        let url = try makeURL("/api/lookup")
        var req = URLRequest(url: url)
        req.timeoutInterval = 5
        let (_, response) = try await URLSession.shared.data(for: req)
        guard let http = response as? HTTPURLResponse else { return false }
        return (200...299).contains(http.statusCode)
    }

    func submitCase(_ body: CreateCaseRequest) async throws -> CreatedCaseSummary {
        let url = try makeURL("/api/cases")
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.timeoutInterval = 35
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONEncoder().encode(body)

        let (data, response) = try await URLSession.shared.data(for: req)
        try validateHTTP(response: response, data: data)
        let decoded = try JSONDecoder().decode(CreateCaseResponse.self, from: data)
        return decoded.caseItem
    }

    func fetchYardInfo(query: String? = nil, ort: String? = nil) async throws -> YardInfoResponse {
        var components = URLComponents()
        components.path = "/api/lookup"
        var items: [URLQueryItem] = []
        if let q = query?.trimmingCharacters(in: .whitespacesAndNewlines), !q.isEmpty {
            items.append(URLQueryItem(name: "q", value: q))
        }
        if let ort = ort?.trimmingCharacters(in: .whitespacesAndNewlines), !ort.isEmpty {
            items.append(URLQueryItem(name: "ort", value: ort))
        }
        if !items.isEmpty {
            components.queryItems = items
        }
        let suffix = components.string ?? "/api/lookup"
        let url = try makeURL(suffix)
        var req = URLRequest(url: url)
        req.timeoutInterval = 8
        let (data, response) = try await URLSession.shared.data(for: req)
        try validateHTTP(response: response, data: data)
        return try JSONDecoder().decode(YardInfoResponse.self, from: data)
    }

    func submitObjection(_ body: ObjectionRequest) async throws -> ObjectionResponse {
        let url = try makeURL("/api/lookup")
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.timeoutInterval = 12
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONEncoder().encode(body)

        let (data, response) = try await URLSession.shared.data(for: req)
        try validateHTTP(response: response, data: data)
        return try JSONDecoder().decode(ObjectionResponse.self, from: data)
    }

    func registerAccount(_ body: RegisterAccountRequest) async throws -> AccountProfile {
        let url = try makeURL("/api/auth")
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.timeoutInterval = 15
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONEncoder().encode(body)

        let (data, response) = try await URLSession.shared.data(for: req)
        try validateHTTP(response: response, data: data)
        return try JSONDecoder().decode(AuthResponse.self, from: data).account
    }

    func loginAccount(email: String, password: String) async throws -> AccountProfile {
        let url = try makeURL("/api/auth")
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.timeoutInterval = 15
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONEncoder().encode(
            LoginAccountRequest(action: "login", email: email, password: password)
        )

        let (data, response) = try await URLSession.shared.data(for: req)
        try validateHTTP(response: response, data: data)
        return try JSONDecoder().decode(AuthResponse.self, from: data).account
    }

    func requestPasswordReset(email: String) async throws -> String {
        let url = try makeURL("/api/auth")
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.timeoutInterval = 15
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONEncoder().encode(
            ForgotPasswordRequest(action: "forgot", email: email)
        )

        let (data, response) = try await URLSession.shared.data(for: req)
        try validateHTTP(response: response, data: data)
        let decoded = try JSONDecoder().decode(GenericOkResponse.self, from: data)
        return decoded.message ?? "Reset-Code gesendet."
    }

    func confirmPasswordReset(email: String, code: String, newPassword: String) async throws -> AccountProfile {
        let url = try makeURL("/api/auth")
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.timeoutInterval = 15
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONEncoder().encode(
            ResetPasswordRequest(action: "reset", email: email, code: code, newPassword: newPassword)
        )

        let (data, response) = try await URLSession.shared.data(for: req)
        try validateHTTP(response: response, data: data)
        return try JSONDecoder().decode(AuthResponse.self, from: data).account
    }

    func deleteAccount(email: String, accountId: String) async throws {
        let url = try makeURL("/api/auth")
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.timeoutInterval = 15
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONEncoder().encode(
            DeleteAccountRequest(action: "delete", email: email, accountId: accountId)
        )

        let (data, response) = try await URLSession.shared.data(for: req)
        try validateHTTP(response: response, data: data)
    }

    private func validateHTTP(response: URLResponse, data: Data) throws {
        guard let http = response as? HTTPURLResponse else {
            throw APIClientError.serverError("Keine Server-Antwort.")
        }
        guard (200...299).contains(http.statusCode) else {
            if let apiErr = try? JSONDecoder().decode(APIErrorResponse.self, from: data) {
                throw APIClientError.serverError(apiErr.error)
            }
            throw APIClientError.serverError("Server-Fehler (\(http.statusCode))")
        }
    }
}
