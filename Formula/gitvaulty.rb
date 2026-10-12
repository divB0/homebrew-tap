class Gitvaulty < Formula
  desc "Git-backed secret access control for teams and agents"
  homepage "https://github.com/divB0/gitvaulty"
  url "https://registry.npmjs.org/gitvaulty/-/gitvaulty-4.3.0.tgz"
  sha256 "b932aeea23b3e1c7ee5e3b189f8b5ac149c65c67ed81e8a3556dcaf548d35c5b"
  license "MIT"

  depends_on "node"

  def install
    system "npm", "install", *std_npm_args
    bin.install_symlink libexec.glob("bin/*")
  end

  test do
    assert_match version.to_s, shell_output("#{bin}/gitvaulty --version")
    assert_match "Git-backed secrets for humans.", shell_output("#{bin}/gitvaulty --help")
  end
end
