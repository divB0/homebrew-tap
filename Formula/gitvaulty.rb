class Gitvaulty < Formula
  desc "Git-backed secret access control for teams and agents"
  homepage "https://github.com/divB0/gitvaulty"
  url "https://registry.npmjs.org/gitvaulty/-/gitvaulty-3.0.0.tgz"
  sha256 "49c758a9a516f0a74dc870f7f3303405c96801e1b7f40f4bb25c08f39d2dd2b1"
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
